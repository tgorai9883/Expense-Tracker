package org.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.PropertyNamingStrategy;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import lombok.*;

@Builder
@JsonNaming(PropertyNamingStrategy.SnakeCaseStrategy.class)
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
@Getter
public class UserInfoDto {

    @JsonProperty("user_id")
    @NonNull
    private String userId;

    @JsonProperty("first_name")
    @NonNull
    private String firstName;

    @JsonProperty("last_name")
    @NonNull
    private String lastName;

    @JsonProperty("email")
    @NonNull
    private String email;

    @JsonProperty("phone_number")
    @NonNull
    private String phoneNumber;

    @JsonProperty("profile_pic")
    private String profilePic;

    public UserInfo toUserInfo() {
        return UserInfo.builder().firstName(firstName).lastName(lastName).email(email).phoneNumber(phoneNumber).userId(userId).profilePic(profilePic).build();
    }
}
