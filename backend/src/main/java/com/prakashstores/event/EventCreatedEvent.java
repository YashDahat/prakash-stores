package com.prakashstores.event;

import com.prakashstores.dto.EventDto;
import lombok.Getter;

/**
 * Published by {@code EventService.createEvent} when an admin adds an event. An async listener emails
 * an announcement to all registered users.
 */
@Getter
public class EventCreatedEvent {

    private final EventDto event;

    public EventCreatedEvent(EventDto event) {
        this.event = event;
    }
}
