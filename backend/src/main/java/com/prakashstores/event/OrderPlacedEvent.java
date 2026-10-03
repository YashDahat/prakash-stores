package com.prakashstores.event;

import com.prakashstores.dto.OrderDto;
import lombok.Getter;

/**
 * Published by {@code OrderService.createOrder} once an order is placed. Carries the fully-mapped
 * {@link OrderDto} (detached) so an async listener can email the customer without touching the DB
 * session. Listener direction is order → notification only, so no bean cycle can form.
 */
@Getter
public class OrderPlacedEvent {

    private final OrderDto order;

    public OrderPlacedEvent(OrderDto order) {
        this.order = order;
    }
}
