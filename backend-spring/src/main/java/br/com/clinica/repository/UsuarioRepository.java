package br.com.clinica.repository;

import br.com.clinica.entity.Usuario;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
  Optional<Usuario> findByNomeUsuarioIgnoreCase(String nomeUsuario);
  long countByPerfilAndAtivoTrue(String perfil);
  long countByPerfil(String perfil);
}
