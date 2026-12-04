export type Language = "et" | "en"

export const translations = {
  et: {
    nav: {
      home: "Avaleht",
      rsvp: "RSVP",
      menu: "Menüü",
  flowers: "Lilled",
  photos: "Fotod",
  info: "Info",
      updates: "Uuendused",
    },
    // Hero
    hero: {
      date: "19. august 2026",
      venue: "Alatskivi Loss",
      ceremony: "Maarja-Magdaleena kirik",
      reception: "Alatskivi Loss",
      saveTheDate: "Randmäed",
    },
    // Countdown
    countdown: {
      days: "päeva",
      hours: "tundi",
      minutes: "minutit",
      seconds: "sekundit",
      until: "pulmapäevast",
    },
    // CTAs
    cta: {
      rsvp: "Kinnita osalemine",
      menu: "Vali menüü",
      flowers: "Kingi lilli",
      info: "Rohkem infot",
      viewUpdates: "Vaata uuendusi",
      subscribe: "Telli uuendused",
    },
    // Updates section
    updates: {
      title: "Uuendused",
      lastUpdated: "Viimati uuendatud",
      noUpdates: "Hetkel uuendusi pole. Tule varsti tagasi!",
      subscribeTitle: "Ole kursis",
      subscribeText: "Sisesta oma e-mail, et saada teavitusi uute muutuste kohta.",
    },
    // RSVP Page
    rsvp: {
      title: "Kinnita osalemine",
      subtitle: "Palun anna meile teada, kas saad tulla",
      firstName: "Eesnimi",
      lastName: "Perekonnanimi",
      email: "E-mail",
      phone: "Telefon",
      attendance: "Osalemine",
      attendanceOptions: {
        ceremonyAndReception: "Laulatus + pidu",
        ceremonyOnly: "Ainult laulatus",
        cantAttend: "Kahjuks ei saa tulla",
      },
      notes: "Lisamärkused",
      notesPlaceholder: "Kui sul on küsimusi või erisoove, kirjuta siia",
      submit: "Saada vastus",
      success: "Aitäh! Sinu vastus on salvestatud.",
      error: "Midagi läks valesti. Palun proovi uuesti.",
      required: "Kohustuslik väli",
    },
    // Menu Page
    menu: {
      title: "Menüüvalik",
      subtitle: "Palun vali oma eelroog, pearoog ja märgi allergeenid",
      firstName: "Eesnimi",
      lastName: "Perekonnanimi",
      email: "E-mail",
      starter: "Eelroog",
      starterOptions: {
        placeholder: "Vali eelroog",
        option1: "Caesari salat röstitud kanafileega",
        option2: "Eesti praejuust muraka vinegreti, marjade ja krõbeda filoga",
        option3: "Vegan eelroog",
      },
      mainCourse: "Pearoog",
      mainCourseOptions: {
        placeholder: "Vali pearoog",
        option1: "Pardifilee",
        option2: "Veisefilee",
        option3: "Vegan pearoog",
      },
      allergies: "Allergiad ja erisoovid",
      allergiesPlaceholder: "Kirjelda allergiaid ja erisoove (nt gluteen, laktoos, pähklid)",
      submit: "Salvesta valik",
      success: "Aitäh! Menüüvalik on salvestatud.",
      error: "Midagi läks valesti. Palun proovi uuesti.",
      required: "Kohustuslik väli",
      note: "Menüüvalik on saadaval ainult neile, kes on kinnitanud osalemise peol.",
    },
    // Flowers Page
    flowers: {
      title: "Kingi lilli",
      subtitle: "Aita meil luua unustamatu lillekaunistus",
      description:
        "Lillede asemel palume panustada meie floristika eelarvesse. Kõik maksed lähevad otse pulmalillede ostuks. Pulma florist valmistab teie kingitud lilledest ilusad seaded, mis kaunistavad peopaika",
      presetAmounts: "Vali summa",
      customAmount: "Muu summa",
      customAmountPlaceholder: "Sisesta summa",
      currency: "€",
      donate: "Maksa",
      processing: "Töötlen...",
      success: "Suur tänu sinu panuse eest!",
      cancel: "Makse tühistati. Proovi uuesti.",
      minAmount: "Minimaalne summa on 1€",
    },
    // Info Page
    info: {
      title: "Kasulik info",
      schedule: {
        title: "Ajakava",
        content: "Täpsem ajakava tuleb varsti...",
      },
      dressCode: {
        title: "Riietuskood",
        content: "Info tuleb varsti...",
      },
      accommodation: {
        title: "Majutus",
        content: "",
        discountCode: "Sooduskood",
        copyCode: "Kopeeri",
        copied: "Kopeeritud!",
        weddingDiscount: "Soodushinnaga, kui mainid broneerimisel meie pulmi!",
        antoniusTitle: "Hotel Antonius",
        antoniusDescription: "Ajalooline butiikhotell Tartu vanalinnas. Pulmakülalistele kehtib eriline soodustus.",
        antoniusWebsite: "Külasta veebilehte",
        antoniusReveal: "Vaata sooduskoodi",
        antoniusDiscount: "Sisesta see kood broneerimisel, et saada pulmakülalise soodustus.",
      },
      transport: {
        title: "Transport ja parkimine",
        content: "Mõlemad kohad on autoga hästi ligipääsetavad. Parkimine on tasuta.",
      },
      children: {
        title: "Lapsed",
        content: "Lapsed on tseremooniale oodatud. Info peo kohta tuleb varsti...",
      },
      gifts: {
        title: "Kingitused",
        content:
          "Suurim kingitus on meile teie kohalolek. Kui soovite meid siiski kingitusega rõõmustada, ootame seda pigem ümbrikus kui esemena.",
      },
      contact: {
        title: "Kontakt",
        content: "Küsimuste korral võta meiega ühendust:",
      },
    },
    // Venue
    venue: {
      title: "Toimumiskoht",
      directions: "Vaata kaarti",
      address: "Lossi 1, 60201 Alatskivi, Tartumaa, Eesti",
    },
    // Landing and gallery pages
    landing: {
      title: "Aitäh, et olid meiega",
      subtitle: "Siit leiad pulmapäeva ilusad hetked. Just sinu tõttu oli see päev nii eriline.",
      galleryCta: "Vaata galeriid",
      lanternHintClick: "Klõpsa, et latern taevasse lennutada",
      lanternHintTap: "Puuduta, et latern taevasse lennutada",
    },
    photos: {
      title: "Pulmapäeva hetked",
      subtitle: "Vali galerii ja meenuta seda ilusat pulmapäeva veel kord.",
      chooseGallery: "Vali galerii...",
      video: "Pulmavideo",
      comingSoon: "Varsti tulekul",
      gateTitle: "Pildid ootavad sind",
      gateText: "Saatsime sulle salasõna e-kirjaga aadressilt {email}. Sisesta see allolevatesse kastidesse ja pildid avanevad.",
      passwordLabel: "Salasõna",
      unlock: "Vaata pilte",
      unlocked: "Pildid on avatud!",
      wrongPassword: "See salasõna ei sobi. Vaata e-kiri üle ja proovi uuesti.",
      tooManyAttempts: "Liiga palju katseid järjest. Proovi tunni aja pärast uuesti või kirjuta meile.",
      unavailable: "Galerii pole hetkel saadaval. Proovi veidi hiljem uuesti.",
      requestPasswordLink: "Kirja ei tulnud? Kirjuta meile ja saadame salasõna uuesti",
      requestPasswordSubject: "Piltide salasõna",
      requestPasswordBody: "Tere!\n\nMa ei leidnud piltide salasõna oma postkastist. Kas saaksite selle mulle saata?\n\nAitäh!",
      ceremonyAndWeddingParty: "Pulmapäev",
      paparazzi: "Paparazzi",
    },
    feedback: {
      eyebrow: "Tagasiside",
      title: "Jaga oma mõtteid",
      subtitle: "Kui soovid, jäta meile paar head sõna või mõni armas mälestus.",
      name: "Nimi (soovi korral)",
      email: "E-mail (soovi korral)",
      message: "Sinu sõnum",
      submit: "Saada tagasiside",
      successTitle: "Aitäh!",
      successMessage: "Sinu mõte jõudis meieni.",
      galleryCta: "Vaata galeriid",
      error: "Midagi läks valesti. Palun proovi uuesti.",
    },
    // Footer
    footer: {
      madeWith: "Tehtud armastusega",
      privacy: "Privaatsuspoliitika",
      allRights: "Kõik õigused kaitstud",
    },
    // Forms
    form: {
      email: "E-mail",
      emailPlaceholder: "sinu@email.ee",
      consent: "Nõustun uuenduste saamisega",
      gdprNote: "Sinu andmeid kasutatakse ainult pulmaga seotud info edastamiseks.",
      submit: "Saada",
    },
    // Weather
    weather: {
      title: "Ilm Alatskivil",
      subtitle: "Praegune ilm toimumiskohas",
      humidity: "Niiskus",
      wind: "Tuul",
      loading: "Laen ilmaandmeid...",
    },
    // Common
    common: {
      loading: "Laadin...",
      error: "Viga",
      success: "Õnnestus",
      back: "Tagasi",
      close: "Sulge",
    },
  },
  en: {
    // Navigation
    nav: {
      home: "Home",
      rsvp: "RSVP",
      menu: "Menu",
  flowers: "Flowers",
  photos: "Photos",
  info: "Info",
      updates: "Updates",
    },
    // Hero
    hero: {
      date: "19 August 2026",
      venue: "Alatskivi Castle",
      ceremony: "Maarja-Magdaleena Church",
      reception: "Alatskivi Castle",
      saveTheDate: "Randmäed",
    },
    // Countdown
    countdown: {
      days: "days",
      hours: "hours",
      minutes: "minutes",
      seconds: "seconds",
      until: "since the wedding day",
    },
    // CTAs
    cta: {
      rsvp: "RSVP",
      menu: "Select Menu",
      flowers: "Gift Flowers",
      info: "More Info",
      viewUpdates: "View Updates",
      subscribe: "Subscribe to Updates",
    },
    // Updates section
    updates: {
      title: "Updates",
      lastUpdated: "Last updated",
      noUpdates: "No updates yet. Check back soon!",
      subscribeTitle: "Stay Updated",
      subscribeText: "Enter your email to receive notifications about new updates.",
    },
    // RSVP Page
    rsvp: {
      title: "RSVP",
      subtitle: "Please let us know if you can make it",
      firstName: "First Name",
      lastName: "Last Name",
      email: "Email",
      phone: "Phone",
      attendance: "Attendance",
      attendanceOptions: {
        ceremonyAndReception: "Ceremony + reception",
        ceremonyOnly: "Ceremony only",
        cantAttend: "Sadly can't attend",
      },
      notes: "Additional Notes",
      notesPlaceholder: "If you have any questions or special requests, write them here",
      submit: "Submit Response",
      success: "Thank you! Your response has been saved.",
      error: "Something went wrong. Please try again.",
      required: "Required field",
    },
    // Menu Page
    menu: {
      title: "Menu Selection",
      subtitle: "Please select your starter, main course and note any allergies",
      firstName: "First Name",
      lastName: "Last Name",
      email: "Email",
      starter: "Starter",
      starterOptions: {
        placeholder: "Select starter",
        option1: "Caesar salad with roasted chicken fillet",
        option2: "Estonian fried cheese with cloudberry vinaigrette, berries and crispy phyllo",
        option3: "Vegan starter",
      },
      mainCourse: "Main Course",
      mainCourseOptions: {
        placeholder: "Select main course",
        option1: "Duck fillet",
        option2: "Beef fillet",
        option3: "Vegan main course",
      },
      allergies: "Allergies and Dietary Needs",
      allergiesPlaceholder: "Describe allergies and dietary needs (e.g., gluten, lactose, nuts)",
      submit: "Save Selection",
      success: "Thanks! Your menu choice has been saved.",
      error: "Something went wrong. Please try again.",
      required: "Required field",
      note: "Menu selection is only available for those who have confirmed attendance at the reception.",
    },
    // Flowers Page
    flowers: {
      title: "Gift Flowers",
      subtitle: "Help us create an unforgettable floral arrangement",
      description:
        "Instead of bringing flowers, we kindly ask you to contribute to our florist budget. All payments go directly towards our wedding flowers.",
      presetAmounts: "Select amount",
      customAmount: "Custom amount",
      customAmountPlaceholder: "Enter amount",
      currency: "€",
      donate: "Pay",
      processing: "Processing...",
      success: "Thank you so much for your contribution!",
      cancel: "Payment was cancelled. Please try again.",
      minAmount: "Minimum amount is €1",
    },
    // Info Page
    info: {
      title: "Useful Information",
      schedule: {
        title: "Schedule",
        content: "Detailed schedule coming soon...",
      },
      dressCode: {
        title: "Dress Code",
        content: "Information coming soon...",
      },
      accommodation: {
        title: "Accommodation",
        content: "",
        discountCode: "Discount Code",
        copyCode: "Copy",
        copied: "Copied!",
        weddingDiscount: "Mention our wedding when booking and you'll get a special discount!",
        antoniusTitle: "Hotel Antonius",
        antoniusDescription: "A historic boutique hotel in Tartu's old town. A special discount applies for wedding guests.",
        antoniusWebsite: "Visit website",
        antoniusReveal: "Show discount code",
        antoniusDiscount: "Enter this code when booking to receive the wedding guest discount.",
      },
      transport: {
        title: "Transport & Parking",
        content: "Both venues are easily accessible by car. Parking is free.",
      },
      children: {
        title: "Children",
        content: "Children are welcome at the ceremony. Party policy information coming soon...",
      },
      gifts: {
        title: "Gifts",
        content:
          "Your presence is the greatest gift of all. If you would still like to give us something, we would kindly prefer a gift in an envelope rather than an item.",
      },
      contact: {
        title: "Contact",
        content: "For questions, please get in touch:",
      },
    },
    // Venue
    venue: {
      title: "Venue",
      directions: "View Map",
      address: "Lossi 1, 60201 Alatskivi, Tartu County, Estonia",
    },
    // Landing and gallery pages
    landing: {
      title: "Thank you for being with us",
      subtitle: "Here you'll find the beautiful moments of the wedding day. You helped make it so special.",
      galleryCta: "View gallery",
      lanternHintClick: "Click to release a lantern into the sky",
      lanternHintTap: "Tap to release a lantern into the sky",
    },
    photos: {
      title: "Wedding day moments",
      subtitle: "Choose a gallery and relive that beautiful wedding day once more.",
      chooseGallery: "Choose a gallery...",
      video: "Wedding video",
      comingSoon: "Coming soon",
      gateTitle: "Your photos are waiting",
      gateText: "We emailed you the password from {email}. Type it into the boxes below and the photos will open.",
      passwordLabel: "Password",
      unlock: "See the photos",
      unlocked: "Photos unlocked!",
      wrongPassword: "That password doesn't match. Check the email and try again.",
      tooManyAttempts: "Too many tries in a row. Please try again in an hour, or write to us.",
      unavailable: "The gallery isn't available right now. Please try again a little later.",
      requestPasswordLink: "No email? Write to us and we'll send the password again",
      requestPasswordSubject: "Photos password",
      requestPasswordBody: "Hi!\n\nI couldn't find the photos password in my inbox. Could you send it to me?\n\nThank you!",
      ceremonyAndWeddingParty: "Wedding day",
      paparazzi: "Paparazzi",
    },
    feedback: {
      eyebrow: "Feedback",
      title: "Share your thoughts",
      subtitle: "If you wish, leave us a few kind words or a cherished memory.",
      name: "Name (optional)",
      email: "Email (optional)",
      message: "Your message",
      submit: "Send feedback",
      successTitle: "Thank you!",
      successMessage: "Your message has reached us.",
      galleryCta: "View gallery",
      error: "Something went wrong. Please try again.",
    },
    // Footer
    footer: {
      madeWith: "Made with love",
      privacy: "Privacy Policy",
      allRights: "All rights reserved",
    },
    // Forms
    form: {
      email: "Email",
      emailPlaceholder: "your@email.com",
      consent: "I agree to receive wedding updates",
      gdprNote: "Your data will only be used for wedding-related communications.",
      submit: "Submit",
    },
    // Weather
    weather: {
      title: "Weather at Alatskivi",
      subtitle: "Current weather at the venue",
      humidity: "Humidity",
      wind: "Wind",
      loading: "Loading weather...",
    },
    // Common
    common: {
      loading: "Loading...",
      error: "Error",
      success: "Success",
      back: "Back",
      close: "Close",
    },
  },
} as const

export type TranslationKeys = typeof translations.et
