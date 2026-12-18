package br.com.clinica.repository;

import br.com.clinica.entity.AtendimentoMedico;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AtendimentoMedicoRepository extends JpaRepository<AtendimentoMedico, Long> {
  Optional<AtendimentoMedico> findByAgendamentoId(Long agendamentoId);

  List<AtendimentoMedico> findTop25ByPacienteIdAndAgendamentoIdNotOrderByIdDesc(
      Long pacienteId, Long agendamentoId);

  @Query("""
      SELECT am FROM AtendimentoMedico am
      JOIN am.paciente p
      JOIN am.medico m
      JOIN am.agendamento ag
      WHERE (:pacienteId IS NULL OR p.id = :pacienteId)
        AND (:medicoId IS NULL OR m.id = :medicoId)
        AND (:dataInicio IS NULL OR ag.dataAgendamento >= :dataInicio)
        AND (:dataFim IS NULL OR ag.dataAgendamento <= :dataFim)
        AND (:q IS NULL OR :q = ''
          OR LOWER(COALESCE(NULLIF(am.pacienteNome, ''), p.nome)) LIKE LOWER(CONCAT('%', :q, '%'))
          OR (:digits <> '' AND p.cpf LIKE CONCAT('%', :digits, '%'))
          OR LOWER(am.cid10) LIKE LOWER(CONCAT('%', :q, '%'))
          OR LOWER(am.hipoteseDiagnostica) LIKE LOWER(CONCAT('%', :q, '%'))
          OR LOWER(m.nome) LIKE LOWER(CONCAT('%', :q, '%')))
      ORDER BY ag.dataAgendamento DESC, ag.horario DESC, am.id DESC
      """)
  Page<AtendimentoMedico> searchAtendimentos(
      @Param("q") String q,
      @Param("digits") String digits,
      @Param("pacienteId") Long pacienteId,
      @Param("medicoId") Long medicoId,
      @Param("dataInicio") String dataInicio,
      @Param("dataFim") String dataFim,
      Pageable pageable);

  @Modifying
  @Query("UPDATE AtendimentoMedico am SET am.pacienteNome = :nome WHERE am.paciente.id = :pacienteId")
  int updatePacienteNomeByPacienteId(@Param("pacienteId") Long pacienteId, @Param("nome") String nome);
}
