package com.fitnessfranchise.backend.admin;

import com.fitnessfranchise.backend.config.WebConfig;
import com.fitnessfranchise.backend.equipment.EquipmentStatus;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AdminEquipmentController.class)
@Import(WebConfig.class)
class AdminEquipmentControllerTest {
    private static final String PATH = "/api/admin/equipments";

    @Autowired MockMvc mvc;
    @MockitoBean AdminEquipmentService equipments;

    @Test
    void listingIsAdminOnlyAndReturnsDatabaseFieldsAndStats() throws Exception {
        when(equipments.list("", AdminEquipmentService.EquipmentFilter.ALL, "", 0))
                .thenReturn(new AdminEquipmentService.Listing(
                        new AdminEquipmentService.Stats(1, 1, 0, 0),
                        List.of(new AdminEquipmentService.Machine(12L, "Tapis", "TREADMILL",
                                "cardio", EquipmentStatus.AVAILABLE)),
                        List.of("cardio"), 0, 8, 1));

        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(PATH).with(user("member").roles("MEMBER"))).andExpect(status().isForbidden());
        mvc.perform(get(PATH).with(user("admin").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.total").value(1))
                .andExpect(jsonPath("$.stats.available").value(1))
                .andExpect(jsonPath("$.machines[0].id").value(12))
                .andExpect(jsonPath("$.machines[0].status").value("AVAILABLE"))
                .andExpect(jsonPath("$.machines[0].passwordHash").doesNotExist());
        verify(equipments).list("", AdminEquipmentService.EquipmentFilter.ALL, "", 0);
    }

    @Test
    void equipmentWritesRequireAdminRoleAndCsrf() throws Exception {
        String machine = """
                {"name":"Tapis","type":"TREADMILL","category":"cardio","status":"AVAILABLE"}
                """;
        var admin = user("admin").roles("ADMIN");
        mvc.perform(post(PATH).with(admin).contentType(MediaType.APPLICATION_JSON).content(machine))
                .andExpect(status().isForbidden());
        mvc.perform(post(PATH).with(user("member").roles("MEMBER")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(machine))
                .andExpect(status().isForbidden());

        when(equipments.create("Tapis", "TREADMILL", "cardio", EquipmentStatus.AVAILABLE))
                .thenReturn(new AdminEquipmentService.Machine(12L, "Tapis", "TREADMILL",
                        "cardio", EquipmentStatus.AVAILABLE));
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(machine))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        mvc.perform(put(PATH + "/12/status").with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DISABLED\"}"))
                .andExpect(status().isNoContent());
        verify(equipments).updateStatus(12L, EquipmentStatus.DISABLED);
    }

    @Test
    void rejectsUnsupportedFieldsAndInvalidStatus() throws Exception {
        var admin = user("admin").roles("ADMIN");
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Tapis\",\"type\":\"TREADMILL\",\"category\":\"cardio\",\"status\":\"AVAILABLE\",\"reference\":\"TC-1\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post(PATH).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Tapis\",\"type\":\"TREADMILL\",\"category\":\"cardio\",\"status\":\"BROKEN\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(equipments);
    }
}
