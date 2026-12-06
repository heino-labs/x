package com.iflytek.skillhub.dto;

import jakarta.validation.constraints.NotBlank;

public record MergeInitiateRequest(
    @NotBlank(message = "Account identifier to merge must not be blank")
    String secondaryIdentifier
) {}
