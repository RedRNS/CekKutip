/*
 * Switches for parts of the site that are built and tested but not shown.
 *
 * FORMAT_PAGE_ENABLED: the /format page (DECISIONS items 141 to 145). It is hidden at the product
 * owner's request (DECISIONS item 147): no link in the header, no route, no entry in the Privacy
 * text, and a visit to /format shows the not-found page. The code, its unit tests, and its Playwright
 * specs stay, so turning it back on is this one line (the specs and the audit scripts follow it).
 */
export const FORMAT_PAGE_ENABLED = false
