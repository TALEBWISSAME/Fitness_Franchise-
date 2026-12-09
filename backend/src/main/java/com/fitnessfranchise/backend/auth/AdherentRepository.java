package com.fitnessfranchise.backend.auth;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AdherentRepository extends JpaRepository<Adherent, Long> {
    interface RegistrationDay {
        java.time.LocalDate getDay();
        long getRegistrations();
    }

    @Query(value = """
        SELECT CAST(created_at AS date) AS day, COUNT(*) AS registrations
        FROM public.adherents
        WHERE role = 'MEMBER' AND created_at < :endExclusive
        GROUP BY CAST(created_at AS date)
        ORDER BY CAST(created_at AS date)
        """, nativeQuery = true)
    java.util.List<RegistrationDay> memberRegistrationsBefore(
        @Param("endExclusive") java.time.LocalDateTime endExclusive);

    long countByRole(Role role);
    @Query("select a from Adherent a where lower(a.email) = lower(:email)")
    Optional<Adherent> findByNormalizedEmail(@Param("email") String email);
}
