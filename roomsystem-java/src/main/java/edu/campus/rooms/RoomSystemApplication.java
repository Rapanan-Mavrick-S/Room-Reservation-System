package edu.campus.rooms;

import java.io.File;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RoomSystemApplication {

    public static void main(String[] args) {

        new File("data").mkdirs();
        SpringApplication.run(RoomSystemApplication.class, args);
        System.out.println("School Room Scheduling System is running. Open the address shown above (default http://localhost:3000)");
    }
}
