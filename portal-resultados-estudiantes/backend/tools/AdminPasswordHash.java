import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class AdminPasswordHash {
    public static void main(String[] args) {
        var console = System.console();
        if (console == null) {
            System.err.println("Abre una terminal interactiva para generar el hash.");
            System.exit(1);
        }

        char[] input = console.readPassword("Contraseña del administrador: ");
        char[] confirmation = console.readPassword("Repite la contraseña: ");
        try {
            if (input == null || confirmation == null || !Arrays.equals(input, confirmation)) {
                System.err.println("Las contraseñas no coinciden.");
                return;
            }
            var password = new String(input);
            if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                System.err.println("Usa al menos 12 caracteres y un máximo de 72 bytes UTF-8.");
                return;
            }
            System.out.println(new BCryptPasswordEncoder(11).encode(password));
        } finally {
            if (input != null) {
                Arrays.fill(input, '\0');
            }
            if (confirmation != null) {
                Arrays.fill(confirmation, '\0');
            }
        }
    }
}
