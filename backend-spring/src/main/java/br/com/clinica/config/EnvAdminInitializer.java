package br.com.clinica.config;

import br.com.clinica.entity.Usuario;
import br.com.clinica.repository.UsuarioRepository;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class EnvAdminInitializer implements ApplicationRunner {

  private final UsuarioRepository usuarioRepository;
  private final PasswordEncoder passwordEncoder;
  private final String adminUsername;
  private final String adminFullName;
  private final String adminPasscode;

  public EnvAdminInitializer(
      UsuarioRepository usuarioRepository,
      PasswordEncoder passwordEncoder,
      @Value("${CLINIC_ADMIN_USERNAME:admin}") String adminUsername,
      @Value("${CLINIC_ADMIN_FULLNAME:Administrador da Clínica}") String adminFullName,
      @Value("${clinica.security.admin-passcode:}") String adminPasscode) {
    this.usuarioRepository = usuarioRepository;
    this.passwordEncoder = passwordEncoder;
    this.adminUsername = adminUsername;
    this.adminFullName = adminFullName;
    this.adminPasscode = adminPasscode;
  }

  @Override
  public void run(ApplicationArguments args) {
    if (adminPasscode == null || adminPasscode.isBlank()) {
      return;
    }
    String login = adminUsername == null || adminUsername.isBlank() ? "admin" : adminUsername.trim();
    String nome = adminFullName == null || adminFullName.isBlank() ? "Administrador da Clínica" : adminFullName.trim();
    String hash = passwordEncoder.encode(adminPasscode.trim());
    String now = Instant.now().toString();

    Usuario usuario = usuarioRepository.findByNomeUsuarioIgnoreCase(login).orElseGet(Usuario::new);
    usuario.setNomeUsuario(login);
    usuario.setNomeCompleto(nome);
    usuario.setSenhaHash(hash);
    usuario.setPerfil("Administrador");
    usuario.setAtivo(true);
    usuario.setAtualizadoEm(now);
    usuarioRepository.save(usuario);
  }
}
