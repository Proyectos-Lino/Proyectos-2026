package pe.portal.students.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class Student {
    private Student() {}

    public record Profile(@NotBlank @Size(max = 100) String givenNames,
                          @NotBlank @Size(max = 100) String familyNames,
                          @NotBlank @Pattern(regexp = "^[+0-9][0-9 ()-]{5,23}$") String phone,
                          @NotBlank @Email @Size(max = 160) String email,
                          @NotBlank @Size(max = 120) String career,
                          @jakarta.validation.constraints.AssertTrue boolean acceptedPrivacy) {}
}
