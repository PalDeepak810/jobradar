package com.jobradar.backend.auth;

import com.jobradar.backend.DTO.RegisterRequest;
import com.jobradar.backend.DTO.AuthResponse;
import com.jobradar.backend.DTO.UserResponse;
import com.jobradar.backend.exception.EmailAlreadyUsedException;
import com.jobradar.backend.exception.InvalidCredentialsException;
import com.jobradar.backend.user.User;
import com.jobradar.backend.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwtService){
        this.users = users;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }


    @Transactional
    public AuthResponse register(RegisterRequest req){
        String email = normalizeEmail(req.email());

        if(users.existsByEmail(email)){
            throw new EmailAlreadyUsedException(email);
        }

        User user = new User();
        user.setEmail(email);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(encoder.encode(req.password()));
        user = users.saveAndFlush(user);

        return authResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(String email, String password) {
        User user = users.findByEmail(normalizeEmail(email))
                .filter(found -> encoder.matches(password, found.getPasswordHash()))
                .orElseThrow(InvalidCredentialsException::new);
        return authResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByEmail(String email) {
        User user = users.findByEmail(normalizeEmail(email))
                .orElseThrow(InvalidCredentialsException::new);
        return toUserResponse(user);
    }

    private AuthResponse authResponse(User user) {
        return new AuthResponse(jwtService.createToken(user), "Bearer",
                jwtService.getExpirationSeconds(), toUserResponse(user));
    }

    private UserResponse toUserResponse(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(java.util.Locale.ROOT);
    }
}
