package br.com.clinica;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class ClinicaApplicationTests {

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private ObjectMapper objectMapper;

  @DynamicPropertySource
  static void sqliteTempDb(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url",
        () -> "jdbc:sqlite:target/clinica-test-" + System.nanoTime() + ".db");
  }

  @Test
  void fluxoCompletoSegurancaVersaoOtimistaEConflitoDeAgenda() throws Exception {
    // 1. Bootstrap inicial de administrador (sem senha fixa)
    MvcResult boot = mockMvc.perform(post("/api/auth/bootstrap-admin")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nomeUsuario", "admin.teste",
                "nomeCompleto", "Administrador de Teste",
                "senha", "Segura@2026",
                "confirmarSenha", "Segura@2026"
            ))))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.token").isNotEmpty())
        .andExpect(jsonPath("$.user.senhaHash").doesNotExist())
        .andReturn();

    String adminToken = objectMapper.readTree(boot.getResponse().getContentAsString())
        .get("token").asText();

    // 2. Criação de médico e verificação RBAC para recepcionista
    mockMvc.perform(post("/api/usuarios")
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nomeUsuario", "recep.teste",
                "nomeCompleto", "Recepcionista Teste",
                "perfil", "Recepcionista",
                "senha", "Recep@2026",
                "confirmarSenha", "Recep@2026"
            ))))
        .andExpect(status().isCreated());

    MvcResult loginRecep = mockMvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nomeUsuario", "recep.teste",
                "senha", "Recep@2026"
            ))))
        .andExpect(status().isOk())
        .andReturn();
    String recepToken = objectMapper.readTree(loginRecep.getResponse().getContentAsString())
        .get("token").asText();

    mockMvc.perform(get("/api/usuarios")
            .header("Authorization", "Bearer " + recepToken))
        .andExpect(status().isForbidden());

    // 3. Cadastro de paciente e bloqueio otimista 409
    MvcResult pacRes = mockMvc.perform(post("/api/pacientes")
            .header("Authorization", "Bearer " + recepToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nome", "Ana Clara Pereira",
                "nomeMae", "Helena Pereira",
                "dataNascimento", "1992-08-14",
                "cpf", "52998224725"
            ))))
        .andExpect(status().isCreated())
        .andReturn();
    JsonNode pacJson = objectMapper.readTree(pacRes.getResponse().getContentAsString()).get("item");
    long pacId = pacJson.get("id").asLong();

    mockMvc.perform(put("/api/pacientes/" + pacId)
            .header("Authorization", "Bearer " + recepToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nome", "Ana Clara Atualizada",
                "nomeMae", "Helena Pereira",
                "dataNascimento", "1992-08-14",
                "cpf", "52998224725",
                "version", 999
            ))))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error").value("CONFLICT"));

    // 4. Cadastro de médico e validação de horário duplo no banco
    MvcResult medRes = mockMvc.perform(post("/api/medicos")
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "nome", "Dr. Lucas Andrade",
                "crm", "CRM-SP 98765",
                "especialidade", "Cardiologia"
            ))))
        .andExpect(status().isCreated())
        .andReturn();
    long medId = objectMapper.readTree(medRes.getResponse().getContentAsString())
        .get("item").get("id").asLong();

    mockMvc.perform(post("/api/agendamentos")
            .header("Authorization", "Bearer " + recepToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "pacienteId", pacId,
                "medicoId", medId,
                "dataAgendamento", "2026-06-15",
                "horario", "09:00",
                "motivo", "Check-up cardiológico"
            ))))
        .andExpect(status().isCreated());

    mockMvc.perform(post("/api/agendamentos")
            .header("Authorization", "Bearer " + recepToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of(
                "pacienteId", pacId,
                "medicoId", medId,
                "dataAgendamento", "2026-06-15",
                "horario", "09:00",
                "motivo", "Tentativa duplicada"
            ))))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.error").value("SLOT_OCCUPIED"));
  }
}
