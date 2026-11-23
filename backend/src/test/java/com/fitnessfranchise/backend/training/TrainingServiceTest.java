package com.fitnessfranchise.backend.training;

import com.fitnessfranchise.backend.auth.AccountStore;
import com.fitnessfranchise.backend.auth.Role;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import static com.fitnessfranchise.backend.training.TrainingModels.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class TrainingServiceTest {
    AccountStore accounts=mock(AccountStore.class);
    TrainingRepository training=mock(TrainingRepository.class);
    TrainingService service=new TrainingService(accounts,training);
    void account(Role role) {
        when(accounts.findByEmail("a@example.test")).thenReturn(Optional.of(new AccountStore.Account(1L,"a@example.test","A","hash",null,null,null,role)));
    }
    ProgramRequest program() { return new ProgramRequest(2L,"Force",LocalDate.now(),"",List.of(new ExerciseRequest("Squat",3,10,BigDecimal.TEN))); }
    ResultRequest result(LocalDate day) { return new ResultRequest(true,3,10,BigDecimal.TEN,day); }
    @Test void memberCannotCreatePrograms() {
        account(Role.MEMBER);
        assertThatThrownBy(() -> service.create("a@example.test",program())).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
        verifyNoInteractions(training);
    }
    @Test void coachCanOnlyCreateForAssignedMember() {
        account(Role.COACH);
        assertThatThrownBy(() -> service.create("a@example.test",program())).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
        verify(training,never()).create(anyLong(),any());
        when(training.assigned(1L,2L)).thenReturn(true);
        when(training.create(eq(1L),any())).thenReturn(7L);
        assertThat(service.create("a@example.test",program())).isEqualTo(7L);
    }
    @Test void resultIsStrictlyOwnedByMemberAndFutureDatesAreRejected() {
        account(Role.MEMBER);
        LocalDate today=LocalDate.now(ZoneId.of("Europe/Paris"));
        assertThatThrownBy(() -> service.saveResult("a@example.test",90,result(today))).isInstanceOf(ResponseStatusException.class).hasMessageContaining("404");
        when(training.ownsExercise(1L,90L)).thenReturn(true);
        assertThatThrownBy(() -> service.saveResult("a@example.test",90,result(today.plusDays(1)))).isInstanceOf(ResponseStatusException.class).hasMessageContaining("400");
        verify(training,never()).saveResult(anyLong(),any());
        service.saveResult("a@example.test",90,result(today));
        verify(training).saveResult(90L,result(today));
    }
    @Test void coachCannotWriteMemberResults() {
        account(Role.COACH);
        assertThatThrownBy(() -> service.saveResult("a@example.test",90,result(LocalDate.now()))).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
        verifyNoInteractions(training);
    }
    @Test void listingAlwaysUsesAuthenticatedAccountAndCurrentRole() {
        account(Role.MEMBER); service.programs("A@EXAMPLE.TEST"); verify(training).programs(1L,false);
        account(Role.COACH); service.programs("a@example.test"); verify(training).programs(1L,true);
        account(Role.ADMIN);
        assertThatThrownBy(() -> service.programs("a@example.test")).isInstanceOf(ResponseStatusException.class).hasMessageContaining("403");
    }
    @Test void memberContextDoesNotExposeOtherAccounts() {
        account(Role.MEMBER); assertThat(service.context("a@example.test").members()).isEmpty(); verifyNoInteractions(training);
    }
}
