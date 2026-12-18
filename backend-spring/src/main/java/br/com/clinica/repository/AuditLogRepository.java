package br.com.clinica.repository;

import br.com.clinica.entity.AuditLogLgpd;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLogLgpd, Long> {
  Page<AuditLogLgpd> findAllByOrderByIdDesc(Pageable pageable);
}
