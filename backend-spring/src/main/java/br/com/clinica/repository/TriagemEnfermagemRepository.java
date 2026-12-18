package br.com.clinica.repository;

import br.com.clinica.entity.TriagemEnfermagem;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TriagemEnfermagemRepository extends JpaRepository<TriagemEnfermagem, Long> {
  Optional<TriagemEnfermagem> findByAgendamentoId(Long agendamentoId);
  List<TriagemEnfermagem> findTop10ByPacienteIdOrderByAtualizadoEmDesc(Long pacienteId);

  @Modifying
  @Query("UPDATE TriagemEnfermagem t SET t.pacienteNome = :nome WHERE t.paciente.id = :pacienteId")
  int updatePacienteNomeByPacienteId(@Param("pacienteId") Long pacienteId, @Param("nome") String nome);
}
