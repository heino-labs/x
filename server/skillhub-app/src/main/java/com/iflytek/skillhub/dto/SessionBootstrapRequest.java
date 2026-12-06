package com.iflytek.skillhub.dto;

import jakarta.validation.constraints.NotBlank;

public record SessionBootstrapRequest(
    @NotBlank(message = "Auth provider must not be blank")
    String provider
) {}
