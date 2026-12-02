/**
 * Beauty Body Clinic Praha on Google, shown on the home page between the
 * actions and the shop (owner, 2026-12-02).
 *
 * Copied by hand from the clinic's Google listing (place ID
 * ChIJe8MgORKSC0cRNUzLs-rza5s, Kosmická 746/19): update `rating`, `count`
 * and `checked` now and then, as the listing changes. The quotes are 5-star
 * Google reviews, word for word (never edit a review's text), chosen short;
 * the author as Google shows the name, shortened to first name and initial.
 */
export type GoogleReview = { text: string; author: string }

export const googleReviews = {
  /** Opens the listing's reviews on Google. */
  url: "https://search.google.com/local/reviews?placeid=ChIJe8MgORKSC0cRNUzLs-rza5s",
  rating: 4.6,
  count: 125,
  /** When the rating and count were read from Google. */
  checked: "2026-12-02",
  reviews: [
    { text: "Profesionalita a očekávané výsledky zaručené. Ráda se vracím", author: "Lucie V." },
    { text: "Jsem moc spokojený s akupunkturou i ostatníma službama.", author: "Erik D." },
    {
      text: "Byla jsem na permanentní akupunktuře. Jsem velmi spokojená. Záda jsou SUPER !!!",
      author: "Lenka S.",
    },
    { text: "Pěkné prostředí, příjemný personál.", author: "Antonia P." },
    { text: "Prostě nejlepší!", author: "Blanka V." },
  ] satisfies GoogleReview[],
}
