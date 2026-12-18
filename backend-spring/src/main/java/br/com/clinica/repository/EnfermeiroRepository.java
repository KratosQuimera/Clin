package br.com.clinica.repository;

import br.com.clinica.entity.Enfermeiro;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnfermeiroRepository extends JpaRepository<Enfermeiro, Long> {
  Optional<Enfermeiro> findByCorenIgnoreCase(String coren);
}
