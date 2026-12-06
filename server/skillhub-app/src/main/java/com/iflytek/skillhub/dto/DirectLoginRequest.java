package com.iflytek.skillhub.dto;

import jakarta.validation.constraints.NotBlank;

public record DirectLoginRequest(
    @NotBlank(message = "Auth provider must not be blank")
    String provider,
    @NotBlank(message = "Username must not be blank")
    String username,
    @NotBlank(message = "Password must not be blank")
    String password
) {}
