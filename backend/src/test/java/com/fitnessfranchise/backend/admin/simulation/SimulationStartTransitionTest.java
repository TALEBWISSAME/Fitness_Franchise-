package com.fitnessfranchise.backend.admin.simulation;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class SimulationStartTransitionTest {
    @Test void permitsFreshStartAndExplicitReplayOnlyFromComplete() {
        assertFalse(SimulationService.requiresCompletedRunCleanup("IDLE", 0, false));
        assertFalse(SimulationService.requiresCompletedRunCleanup("STOPPED", 0, false));
        assertFalse(SimulationService.requiresCompletedRunCleanup("COMPLETE", 0, false));
        assertTrue(SimulationService.requiresCompletedRunCleanup("COMPLETE", 25, true));
    }

    @Test void refusesRunningPausedAndUnconfirmedOrStoppedScenarios() {
        for (String status : new String[] {"RUNNING", "PAUSED"}) {
            assertEquals(409, assertThrows(ResponseStatusException.class,
                () -> SimulationService.requiresCompletedRunCleanup(status, 0, false)).getStatusCode().value());
        }
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> SimulationService.requiresCompletedRunCleanup("COMPLETE", 1, false)).getStatusCode().value());
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> SimulationService.requiresCompletedRunCleanup("STOPPED", 1, true)).getStatusCode().value());
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> SimulationService.requiresCompletedRunCleanup("IDLE", 0, true)).getStatusCode().value());
    }
}
