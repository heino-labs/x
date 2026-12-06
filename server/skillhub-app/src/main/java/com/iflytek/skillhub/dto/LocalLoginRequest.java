package com.iflytek.skillhub.dto;

import jakarta.validation.constraints.NotBlank;

public record LocalLoginRequest(
    @NotBlank(message = "Username must not be blank")
    String username,
    @NotBlank(message = "Password must not be blank")
    String password
) {}
