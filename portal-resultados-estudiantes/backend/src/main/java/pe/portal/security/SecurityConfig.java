package pe.portal.security;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.Semaphore;

@Configuration
public class SecurityConfig {
    @Bean
    UserDetailsService administrators(@Value("${portal.admin.username}") String username,
                                      @Value("${portal.admin.password-hash}") String hash) {
        if (username.isBlank() || !hash.matches("\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}")) {
            throw new IllegalStateException("Configura PORTAL_ADMIN_USER y PORTAL_ADMIN_PASSWORD_HASH (bcrypt).");
        }
        return new InMemoryUserDetailsManager(User.withUsername(username.strip()).password(hash).roles("ADMIN").build());
    }

    @Bean
    BCryptPasswordEncoder bcrypt() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain applicationSecurity(HttpSecurity http, RequestLimits limits,
                                            @Value("${server.servlet.session.cookie.secure}") boolean secure,
                                            @Value("${portal.public.max-inflight}") int maxPublicRequests,
                                            @Value("${portal.public.writes-per-ip}") int writesPerIp) throws Exception {
        var csrf = new CookieCsrfTokenRepository();
        csrf.setCookieCustomizer(cookie -> cookie.secure(secure).httpOnly(true).sameSite("Lax"));
        return http
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET, "/api/csrf", "/actuator/health").permitAll()
                        .requestMatchers("/api/public/**", "/api/admin/login").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .csrf(settings -> settings.csrfTokenRepository(csrf))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, error) -> response.setStatus(401))
                        .accessDeniedHandler((request, response, error) -> response.setStatus(403)))
                .formLogin(login -> login
                        .loginProcessingUrl("/api/admin/login")
                        .successHandler((request, response, authentication) -> response.setStatus(204))
                        .failureHandler((request, response, error) -> response.setStatus(401)))
                .logout(logout -> logout.logoutUrl("/api/admin/logout")
                        .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204)))
                .addFilterBefore(requestGuard(limits, maxPublicRequests, writesPerIp), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    private OncePerRequestFilter requestGuard(RequestLimits limits, int maxPublicRequests, int writesPerIp) {
        var publicRequests = new Semaphore(maxPublicRequests);
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                    throws ServletException, IOException {
                var path = request.getServletPath();
                boolean login = path.equals("/api/admin/login") && request.getMethod().equals("POST");
                boolean publicRequest = path.startsWith("/api/public/");
                boolean publicWrite = publicRequest && request.getMethod().equals("POST");
                if ((login && !limits.allow("login", request.getRemoteAddr(), 15))
                        || (publicWrite && !limits.allow("public-write", request.getRemoteAddr(), writesPerIp))) {
                    response.setStatus(429);
                    response.setHeader("Retry-After", "60");
                    return;
                }
                if (!publicRequest) {
                    chain.doFilter(request, response);
                    return;
                }
                if (!publicRequests.tryAcquire()) {
                    response.setStatus(503);
                    response.setHeader("Retry-After", "3");
                    return;
                }
                try {
                    chain.doFilter(request, response);
                } finally {
                    publicRequests.release();
                }
            }
        };
    }
}
