
package com.backend.dto.farm;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AvailableWorkerResponse {

    private Long id;
    private String name;
    private String email;
    private String mobile;
}
