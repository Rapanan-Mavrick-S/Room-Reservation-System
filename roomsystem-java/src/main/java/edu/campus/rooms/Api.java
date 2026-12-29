package edu.campus.rooms;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;


public final class Api {

    private Api() {
    }

    public static Map<String, Object> map(Object... keysAndValues) {
        Map<String, Object> result = new LinkedHashMap<>();
        int i = 0;
        while (i < keysAndValues.length) {
            result.put(String.valueOf(keysAndValues[i]), keysAndValues[i + 1]);
            i = i + 2;
        }
        return result;
    }

    public static Map<String, Object> ok(String message) {
        return map("success", true, "message", message);
    }

    
    public static String text(Object value) {
        if (value == null) {
            return "";
        }
        return String.valueOf(value).trim();
    }

   
    public static String raw(Object value) {
        if (value == null) {
            return "";
        }
        return String.valueOf(value);
    }


    public static long number(Object value) {
        try {
            return (long) Double.parseDouble(text(value));
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    public static Map<String, Object> body(Map<String, Object> maybeNull) {
        if (maybeNull == null) {
            return new HashMap<>();
        }
        return maybeNull;
    }
}
