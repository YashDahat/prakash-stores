package com.prakashstores;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync // enables @Async email sending so mail never blocks request threads
public class PrakashStoresApplication {
    public static void main(String[] args) {
        SpringApplication.run(PrakashStoresApplication.class, args);
    }
}
