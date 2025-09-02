package org.example.service;

import org.example.entity.UserInfo;
import org.example.entity.UserInfoDto;
import org.example.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;

@Service
public class UserService {
    @Autowired
    private UserRepository userRepository;

    public UserInfoDto createOrUpdateUser(UserInfoDto userInfoDto) {
        UnaryOperator<UserInfo> updatingUser = (existingUser) -> {
            if(userInfoDto.getFirstName() != null) existingUser.setFirstName(userInfoDto.getFirstName());
            if(userInfoDto.getLastName() != null) existingUser.setLastName(userInfoDto.getLastName());
            if(userInfoDto.getEmail() != null) existingUser.setEmail(userInfoDto.getEmail());
            if(userInfoDto.getPhoneNumber() != null) existingUser.setPhoneNumber(userInfoDto.getPhoneNumber());
            if(userInfoDto.getProfilePic() != null) existingUser.setProfilePic(userInfoDto.getProfilePic());
            return userRepository.save(existingUser);
        };
        Supplier<UserInfo> createUser = () -> {
            return userRepository.save(userInfoDto.toUserInfo());
        };
        UserInfo userInfo = userRepository.findByUserId(userInfoDto.getUserId())
                .map(updatingUser)
                .orElseGet(createUser);
        return UserInfoDto.builder()
                .userId(userInfo.getUserId())
                .firstName(userInfo.getFirstName())
                .lastName(userInfo.getLastName())
                .email(userInfo.getEmail())
                .phoneNumber(userInfo.getPhoneNumber())
                .profilePic(userInfo.getProfilePic())
                .build();
    }

    public UserInfoDto getUser(String userId) throws Exception {
        Optional<UserInfo> userInfoOptional = userRepository.findById(userId);
        if(userInfoOptional.isEmpty()) {
            throw new Exception("User not found");
        }
        UserInfo userInfo = userInfoOptional.get();
        return UserInfoDto.builder()
                .userId(userInfo.getUserId())
                .firstName(userInfo.getFirstName())
                .lastName(userInfo.getLastName())
                .email(userInfo.getEmail())
                .phoneNumber(userInfo.getPhoneNumber())
                .profilePic(userInfo.getProfilePic())
                .build();
    }
}
