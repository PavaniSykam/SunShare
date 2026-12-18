package com.sunshare;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class SunshareApplication {

    public static void main(String[] args) {
        SpringApplication.run(SunshareApplication.class, args);
    }
}
