package com.iflytek.skillhub.dto;

import jakarta.validation.constraints.NotNull;

public record MergeVerifyRequest(
    @NotNull(message = "Merge request ID must not be null")
    Long mergeRequestId
) {}
