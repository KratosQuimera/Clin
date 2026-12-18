package br.com.clinica.repository;

import br.com.clinica.entity.AtestadoMedico;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AtestadoMedicoRepository extends JpaRepository<AtestadoMedico, Long> {
  List<AtestadoMedico> findByAtendimentoIdOrderByIdDesc(Long atendimentoId);

  @Modifying
  @Query("UPDATE AtestadoMedico a SET a.pacienteNome = :nome WHERE a.paciente.id = :pacienteId")
  int updatePacienteNomeByPacienteId(@Param("pacienteId") Long pacienteId, @Param("nome") String nome);
}
