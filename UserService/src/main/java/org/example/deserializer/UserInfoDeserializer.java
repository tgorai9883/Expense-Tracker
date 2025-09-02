package org.example.deserializer;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.kafka.common.header.Headers;
import org.apache.kafka.common.serialization.Deserializer;
import org.example.entity.UserInfoDto;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.Map;

public class UserInfoDeserializer implements Deserializer<UserInfoDto> {
    @Override
    public void configure(Map<String, ?> configs, boolean isKey) {}

    @Override
    public UserInfoDto deserialize(String arg0, byte[] bytes) {
        ObjectMapper objectMapper = new ObjectMapper();
        UserInfoDto userInfoDto = null;
        try {
            userInfoDto = objectMapper.readValue(bytes, UserInfoDto.class);
        } catch (IOException e) {
            System.out.println("Could not deserialize UserInfoDto");
            System.out.println(e.getMessage());
        }
        return userInfoDto;
    }


    @Override
    public void close() {}
}
