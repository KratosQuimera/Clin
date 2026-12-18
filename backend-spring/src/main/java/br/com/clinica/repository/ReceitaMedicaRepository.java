package br.com.clinica.repository;

import br.com.clinica.entity.ReceitaMedica;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceitaMedicaRepository extends JpaRepository<ReceitaMedica, Long> {
  List<ReceitaMedica> findByAtendimentoIdOrderByIdDesc(Long atendimentoId);
  List<ReceitaMedica> findTop5ByPacienteIdAndAgendamentoIdNotOrderByIdDesc(Long pacienteId, Long agendamentoId);

  @Modifying
  @Query("UPDATE ReceitaMedica r SET r.pacienteNome = :nome WHERE r.paciente.id = :pacienteId")
  int updatePacienteNomeByPacienteId(@Param("pacienteId") Long pacienteId, @Param("nome") String nome);
}
