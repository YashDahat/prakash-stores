package com.webappfoundation.site;

/** Audit action names for the site features (recorded through the foundation AuditService). */
public final class SiteAuditActions {

    public static final String SHOP_FACET_UPSERT = "SHOP_FACET_UPSERT";
    public static final String SHOP_FACET_DELETE = "SHOP_FACET_DELETE";
    public static final String SHOP_FACET_IMPORT = "SHOP_FACET_IMPORT";
    public static final String SIZE_CHART_UPSERT = "SIZE_CHART_UPSERT";
    public static final String SIZE_CHART_DELETE = "SIZE_CHART_DELETE";
    public static final String SIZE_CHART_IMPORT = "SIZE_CHART_IMPORT";
    public static final String PICKUP_WINDOW_UPSERT = "PICKUP_WINDOW_UPSERT";
    public static final String PICKUP_WINDOW_DELETE = "PICKUP_WINDOW_DELETE";
    public static final String PICKUP_WINDOW_IMPORT = "PICKUP_WINDOW_IMPORT";
    public static final String STOCK_COUNT_IMPORT = "STOCK_COUNT_IMPORT";
    public static final String VISIT_SLOT_UPSERT = "VISIT_SLOT_UPSERT";
    public static final String VISIT_SLOT_DELETE = "VISIT_SLOT_DELETE";
    public static final String VISIT_SLOT_IMPORT = "VISIT_SLOT_IMPORT";
    public static final String BLACKOUT_UPSERT = "BLACKOUT_UPSERT";
    public static final String BLACKOUT_DELETE = "BLACKOUT_DELETE";
    public static final String BLACKOUT_IMPORT = "BLACKOUT_IMPORT";
    public static final String VISIT_BOOKED = "VISIT_BOOKED";
    public static final String SITE_SETTING_UPDATE = "SITE_SETTING_UPDATE";
    public static final String SITE_SETTING_IMPORT = "SITE_SETTING_IMPORT";
    public static final String SUGGESTION_STATUS = "SUGGESTION_STATUS";
    public static final String SUGGESTION_UPSERT = "SUGGESTION_UPSERT";
    public static final String SUGGESTION_DELETE = "SUGGESTION_DELETE";
    public static final String SUGGESTION_IMPORT = "SUGGESTION_IMPORT";

    private SiteAuditActions() {
    }
}
