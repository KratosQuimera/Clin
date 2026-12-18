package br.com.clinica.repository;

import br.com.clinica.entity.Agendamento;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {
  @Query("""
    SELECT a FROM Agendamento a
    JOIN FETCH a.paciente p
    JOIN FETCH a.medico m
    WHERE (:inicio IS NULL OR a.dataAgendamento >= :inicio)
      AND (:fim IS NULL OR a.dataAgendamento <= :fim)
      AND (:medicoId IS NULL OR m.id = :medicoId)
      AND (:pacienteId IS NULL OR p.id = :pacienteId)
      AND (:status IS NULL OR a.status = :status)
    ORDER BY a.dataAgendamento ASC, a.horario ASC
  """)
  List<Agendamento> findFiltered(
      @Param("inicio") String inicio,
      @Param("fim") String fim,
      @Param("medicoId") Long medicoId,
      @Param("pacienteId") Long pacienteId,
      @Param("status") String status);

  long countByPacienteId(Long pacienteId);
  long countByMedicoId(Long medicoId);
}
