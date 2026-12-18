package br.com.clinica.repository;

import br.com.clinica.entity.Medico;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MedicoRepository extends JpaRepository<Medico, Long> {
  Optional<Medico> findByCrmIgnoreCase(String crm);
}
