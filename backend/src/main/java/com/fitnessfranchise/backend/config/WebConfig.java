package com.fitnessfranchise.backend.config;

import com.fitnessfranchise.backend.auth.AccountService;
import com.fitnessfranchise.backend.auth.AdminAccess;
import com.fitnessfranchise.backend.auth.CoachAccess;
import com.fitnessfranchise.backend.auth.MemberAccess;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.cors.*;
import org.springframework.web.servlet.config.annotation.*;
import java.util.List;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    private static final List<String> PASSWORD_RESET_ORIGINS =
            List.of("http://localhost:8080", "http://127.0.0.1:8080");
    private static final String[] PASSWORD_RESET_METHODS = {"GET", "POST"};
    private static final String[] PASSWORD_RESET_HEADERS = {"Content-Type", "X-CSRF-TOKEN"};

    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
    @Bean UserDetailsService userDetailsService(ObjectProvider<AccountService> accounts) {
        return email -> {
            AccountService service = accounts.getIfAvailable();
            if (service == null) throw new UsernameNotFoundException("Invalid credentials");
            return service.loadUserByUsername(email);
        };
    }
    @Bean SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectProvider<MemberAccess> memberAccess,
                                                   ObjectProvider<CoachAccess> coachAccess,
                                                   ObjectProvider<AdminAccess> adminAccess) throws Exception {
        var cors = new UrlBasedCorsConfigurationSource();
        var configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        configuration.setAllowedHeaders(List.of("Content-Type", "X-CSRF-TOKEN"));
        configuration.setAllowCredentials(true);
        var healthCors = new CorsConfiguration(configuration);
        healthCors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        var passwordResetFormCors = new CorsConfiguration();
        passwordResetFormCors.setAllowedOrigins(PASSWORD_RESET_ORIGINS);
        passwordResetFormCors.setAllowedMethods(List.of(PASSWORD_RESET_METHODS));
        passwordResetFormCors.setAllowedHeaders(List.of(PASSWORD_RESET_HEADERS));
        passwordResetFormCors.setAllowCredentials(true);
        cors.registerCorsConfiguration("/api/me/health/**", healthCors);
        cors.registerCorsConfiguration("/api/me/meals/**", healthCors);
        cors.registerCorsConfiguration("/api/me/recipes/**", healthCors);
        cors.registerCorsConfiguration("/api/auth/password-reset", passwordResetFormCors);
        cors.registerCorsConfiguration("/api/**", configuration);
        http.cors(c -> c.configurationSource(cors))
            .addFilterBefore((request, response, chain) -> {
                var authentication = SecurityContextHolder.getContext().getAuthentication();
                if (authentication != null) {
                    boolean member = authentication.getAuthorities().stream()
                            .anyMatch(authority -> "ROLE_MEMBER".equals(authority.getAuthority()));
                    boolean coach = authentication.getAuthorities().stream()
                            .anyMatch(authority -> "ROLE_COACH".equals(authority.getAuthority()));
                    var memberGuard = member ? memberAccess.getIfAvailable() : null;
                    var coachGuard = coach ? coachAccess.getIfAvailable() : null;
                    boolean admin = authentication.getAuthorities().stream()
                            .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
                    var adminGuard = admin ? adminAccess.getIfAvailable() : null;
                    boolean invalidMember = memberGuard != null && !memberGuard.isSessionCurrent(authentication);
                    boolean invalidCoach = coachGuard != null && !coachGuard.isSessionCurrent(authentication);
                    boolean invalidAdmin = adminGuard != null && !adminGuard.isSessionCurrent(authentication);
                    if (invalidMember || invalidCoach || invalidAdmin) {
                        var session = ((HttpServletRequest) request).getSession(false);
                        if (session != null) {
                            try { session.invalidate(); }
                            catch (IllegalStateException alreadyInvalidated) { /* Another request cleared this session. */ }
                        }
                        SecurityContextHolder.clearContext();
                    }
                }
                chain.doFilter(request, response);
            }, AuthorizationFilter.class)
            .authorizeHttpRequests(a -> a
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/api/health", "/api/auth/csrf", "/api/auth/register", "/api/auth/login",
                    "/api/auth/password-reset", "/api/auth/password-reset/request",
                    "/api/auth/confirm-email/resend").permitAll()
                .requestMatchers("/api/auth/confirm-email", "/api/auth/set-coach-password").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/email-confirmation.css").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/coach/**").hasRole("COACH")
                .requestMatchers(org.springframework.http.HttpMethod.GET,
                    "/api/training/context", "/api/training/programs").hasAnyRole("COACH", "MEMBER")
                .requestMatchers(org.springframework.http.HttpMethod.POST,
                    "/api/training/programs").hasRole("COACH")
                .requestMatchers(org.springframework.http.HttpMethod.PUT,
                    "/api/training/exercises/*/result").hasRole("MEMBER")
                .requestMatchers("/api/activities", "/api/activities/dashboard",
                    "/api/me/activity-summary", "/api/me/activity-trend", "/api/me/weekly-goal").hasRole("MEMBER")
                .requestMatchers("/api/me/health/**", "/api/me/nutrition/**", "/api/me/meals/**",
                    "/api/me/recipes/**", "/api/me/badges/**", "/api/foods").hasRole("MEMBER")
                .requestMatchers("/api/me/history").hasRole("MEMBER")
                .requestMatchers("/api/me", "/api/equipments").hasAnyRole("MEMBER", "COACH", "ADMIN")
                .anyRequest().denyAll())
            .requestCache(c -> c.disable())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> {
                    res.setStatus(401); res.setContentType("application/json");
                    res.getWriter().write("{\"error\":\"UNAUTHENTICATED\"}");
                })
                .accessDeniedHandler((req, res, ex) -> {
                    res.setStatus(403); res.setContentType("application/json");
                    res.getWriter().write("{\"error\":\"FORBIDDEN\"}");
                }))
            .formLogin(f -> f.loginProcessingUrl("/api/auth/login").usernameParameter("email")
                .successHandler((req, res, auth) -> {
                    res.setContentType("application/json"); res.getWriter().write("{\"status\":\"AUTHENTICATED\"}");
                })
                .failureHandler((req, res, ex) -> {
                    res.setStatus(401); res.setContentType("application/json");
                    res.getWriter().write("{\"error\":\"INVALID_CREDENTIALS\"}");
                }))
            .logout(l -> l.logoutUrl("/api/auth/logout").invalidateHttpSession(true)
                .deleteCookies("JSESSIONID").logoutSuccessHandler((req, res, auth) -> res.setStatus(204)));
        return http.build();
    }
    @Override public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/activities").allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE").allowCredentials(true);
        registry.addMapping("/api/auth/password-reset").allowedOrigins(
                        PASSWORD_RESET_ORIGINS.toArray(String[]::new))
                .allowedMethods(PASSWORD_RESET_METHODS)
                .allowedHeaders(PASSWORD_RESET_HEADERS)
                .allowCredentials(true);
        registry.addMapping("/api/**").allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE").allowCredentials(true);
    }
}
