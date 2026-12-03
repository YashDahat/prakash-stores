package com.webappfoundation.site.visit;

/** Which kind of visit a slot accepts. */
public enum VisitSlotMode {
    IN_STORE, WHATSAPP_VIDEO, BOTH;

    public boolean accepts(VisitMode mode) {
        return this == BOTH || (this == IN_STORE && mode == VisitMode.IN_STORE)
                || (this == WHATSAPP_VIDEO && mode == VisitMode.WHATSAPP_VIDEO);
    }
}
