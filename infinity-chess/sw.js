// Offline und Updates: Die App läuft immer aus dem Speicher. Eine neue Version wird im Hintergrund geladen
// und wartet, bis jemand „Aktualisieren“ drückt. Version und Dateiliste schreibt `npm run release`.

// release:start
const VERSION = '01.01.2027, 18:53';
const DATEIEN = {
  './': 'sha256-XUSpe170ITkm2efMWwrym1iorEIZG5zYkOmkhtN5qW4=',
  'manifest.webmanifest': 'sha256-QZdOQmOygMaqJo+IHmFJCKSKBtiVgTj0kNB21s2WuJ0=',
  'apple-touch-icon.png': 'sha256-IzimiA93Df7ikwvbPosrEcMvIPOdPuG/z4TrnPQT1MM=',
  'icon-192.png': 'sha256-LSMleHdgPVI+nGzjzfG9T3PaWpRvV8jvmcRypDDjV9w=',
  'icon-512.png': 'sha256-SniX7vg8jHqrQcoBE2fNQnZx+WFNtqB46/o+uTMXFAs=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-500.woff2': 'sha256-il/X848qsohbOj/+d3GXrxHRUljPBDBQDAO5WspEpZk=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-800.woff2': 'sha256-M5PUuhi5iMZDlUnLQRacZODk9UXd8ZJbV2QPlShLQMI=',
  'styles/anleitung.css': 'sha256-vboHIbi28e01FIPOIdKVNW/1VB0zHlRSt8v32qb4A6A=',
  'styles/archiv.css': 'sha256-92ApZ+up8rxPhBavWRKQwhN/3VNQE8ZMAhdAMBWamgQ=',
  'styles/armee.css': 'sha256-NVDWFCMvL70Nr6blFwOiVklRu/h/RscXyCMIK4VbBSk=',
  'styles/bausteine.css': 'sha256-5CU0bWx1JvhZmFKPnYU7Sr1p+gPK+oDK0iHnJSIArg0=',
  'styles/brett.css': 'sha256-mZwZRtDH2Muq1NEZyvB+1cDDClfdJaJLl7K01wEYUXU=',
  'styles/dialog.css': 'sha256-D3/jAA6KnqXHwAhozXxn5B4Gbx4mx7zW9MJ9EoDHyZg=',
  'styles/einrichten.css': 'sha256-sknMDTEeAjT4iQKChNkZQfYJXpzJWXUiRd6mz4ewTtU=',
  'styles/einstellungen.css': 'sha256-swK8xHXVdIV5xTDm7nnnFVBhWmYSbrkbg3yXcfuTf2Y=',
  'styles/erfolge.css': 'sha256-hkWfJkj3TS5LdZTLRMx1sovtdEXoNQ/urJ1c6oexmxY=',
  'styles/grundlage.css': 'sha256-zs/19eiysF/iU0atBQaoyvYwQdeamqBh0n+0A7FPz0Q=',
  'styles/installieren.css': 'sha256-Lx1t394isQoJMKOGfwwNzud3VxRrefynbkHYYWuVJ6Q=',
  'styles/lernen.css': 'sha256-g3cRHCpSf/GAt3fI5yWdMQPKmMpYe2oKsXUyhgoiIF4=',
  'styles/menue.css': 'sha256-hXT3XsDFtq2aCZj+hxYxdA5SwsXpxtO7gmVSur21D40=',
  'styles/overlay.css': 'sha256-qwLvyzYXljSTvOkYxyDsMi7zBgZ2J5En0oX0UghHP9E=',
  'styles/profil.css': 'sha256-p54xC3DJQDo+wgPJTO1w1fwb8JvMuvDv03M3GfPx77s=',
  'styles/raetsel.css': 'sha256-I6cFRLsKKrtVDDtSFP0/30vLTSVgIhZBBN64av4ZuUg=',
  'styles/rueckblick.css': 'sha256-vKJY8Uehb73xAKQr4Qx0rfYYmIQJr4tj0TU7bvqo6bo=',
  'styles/schriften.css': 'sha256-ovNQuOyYpqXGw75dUOAm5Gu0rf+Z5Lwp2ih/lKO7RW8=',
  'styles/shop.css': 'sha256-2MVrdwnN+pYnmL3vtrNqOW8WT+o7L+0XIL+9vjxrBcc=',
  'styles/spielfeld.css': 'sha256-KoKyQiozpXHyMnGmSkhu0ajUB2dO7BUBqCAPPn6aQEQ=',
  'styles/tabs.css': 'sha256-mH/08b4YdoBnAwm7ieADf/8Rdk+/ivbthBPfuG8tTws=',
  'styles/update.css': 'sha256-qjShhASg6gSNJtZA+y7dtKJ7YcNijmRJ9+0Sa0DtP5k=',
  'src/data/abzeichen.js': 'sha256-nI9JTriq8cf3h0NNT0RpQCjPRwTgCkG2EljcdZr+ptc=',
  'src/data/botelo.js': 'sha256-jZ4BNQt3fCkoKNGLTCrq4unmrzDNBJL/zIVvMWHyX+4=',
  'src/data/bots.js': 'sha256-y3UhaqO0yjh4k1TjUTsG53SH8V0aCgLBKnptZP3Clhc=',
  'src/data/erfolge.js': 'sha256-xekDGBWyxCLek/uXAI5YeUqNGCDhO6+ih+NyZl288T8=',
  'src/data/figuren.js': 'sha256-/y+Z5wPpOsG9MXR1oSNS/dNxZwcBi1nR5k3hpwo7/9E=',
  'src/data/lektionen.js': 'sha256-Wq05noh9byxc0wFsvuNgGL+6qFdIBJSKUEhJZjAihbs=',
  'src/data/neuigkeiten.js': 'sha256-VAHDClCtqy2yXpgyCwpiEJ0A7o/OMt9mX43jnU08TKg=',
  'src/data/shop.js': 'sha256-mvzAEzHK4TD8YPBdN5ycPMCa6j11j0ZKten5hlXxmSY=',
  'src/data/sprueche.js': 'sha256-aVPEJeMQv+n6sCgT448Y1H6ECtVKyTswS7db8KGPN38=',
  'src/data/startstellungen.js': 'sha256-kWZW8tU9TZV7C70O34I8WYPJP1jHiDmrEb+3BNdH5qU=',
  'src/data/strategieaufgaben.js': 'sha256-9iU5j+Oh/KaRrJhHRSq/lGd92VEWZ83IbK0FHbqcmWc=',
  'src/data/strategielektionen.js': 'sha256-+pkfvqfWugyYTQPMgKO6jX+GDFquK5qrPtCltfJvgdM=',
  'src/data/tagesraetsel.js': 'sha256-GbQ8ukEqVBuIa8DeRcJiW4YwkjCT0ECzMOgfFvoQBxg=',
  'src/engine/analyse.js': 'sha256-79MhfQRuCn/SwamPzUebOB0FlWxH0LwCXaNWGAwP5s8=',
  'src/engine/armee.js': 'sha256-TofXQPo8aSOeEjfTnpjilFMqV5y7YykA9e/1C9kS8X0=',
  'src/engine/bewertung.js': 'sha256-W5BruIKGVL0TS2VD+dVLVivO+ba3oTjnJ+NpryGjO88=',
  'src/engine/bot.js': 'sha256-8KJDcB70PYGXARoktTZzFyn6QwUsKOySrT+62j+garM=',
  'src/engine/brett.js': 'sha256-hYqZb2aIEmL6HT/X8hNtk3OhA598duLPPejpxovpvoA=',
  'src/engine/coach.js': 'sha256-C1ixr7W6FW7NYnu+/VGKZtPzFnHBrupJp/WyZSWWvzI=',
  'src/engine/folgen.js': 'sha256-hkrrTx47ro7rth6goLUrQdA7wJ0MgKB0BV+E4R9jXQw=',
  'src/engine/index.js': 'sha256-72owiAmEZg7MQawJE6cEppw8xahD+BeJ2xMai8i2dkw=',
  'src/engine/konstanten.js': 'sha256-gGIP+CDhoxRipbUnoW5NjKt9Qj2j/MIMF2iErDEJfHs=',
  'src/engine/merkmale.js': 'sha256-dDogOD+Tge5ePJlbwFuP4iSvRapcVJQzVgM0e2RWZks=',
  'src/engine/notation.js': 'sha256-EGzWiV+sjFmkbZ3XGCb5rVyJE2o5OLRed9qV9ujcDLk=',
  'src/engine/raetsel.js': 'sha256-hXRCS9QIJJYsWaTPfzwokI12JE/GS+hvJp5Me4pesTY=',
  'src/engine/rechner.js': 'sha256-30Sow6o41oD2tNJgrbWXspHQmmesROZ3Mth3Jt0MCMI=',
  'src/engine/regeln.js': 'sha256-jCqqjq3umgMACgS8usz6PplPsAnfI6pjgN+emBbITkE=',
  'src/engine/remis.js': 'sha256-8eI54eJwQUYn48VF7IehnrmWMrDZKch8VPf7uqY+R7Y=',
  'src/engine/suche.js': 'sha256-wwEh8sDQj/F5+nGFUt2+Rl3IbMwjZAzomHwvH8a6Ew0=',
  'src/engine/tiefensuche.js': 'sha256-d3h4JLoALye+dcnooN37tiOlNg1NXwXh0DVZhdD6n/4=',
  'src/engine/uebung.js': 'sha256-PLldDvS+xTQbroqnZwLjAj8gwnOfjLTjUq7lB/zSbss=',
  'src/engine/wege.js': 'sha256-U8Bzz9tuSzRt3pUf5WC434LFXdjVwZB3uWjIC6Ejmy0=',
  'src/engine/worker.js': 'sha256-SIToF5Yc0pP3SiyRkZvGsCZ9aNPGVGiYpmcs3B3MLL0=',
  'src/features/anleitung/anleitung.js': 'sha256-IPCrOFBIuTmvZ//RsGR7m+U7sdGHKXDRorlKWvzHeMA=',
  'src/features/archiv/archiv.js': 'sha256-2y9SLPBZtxB2SxnVmzfsz1XUBUcDBpxe1/n+s7Hwcqs=',
  'src/features/archiv/daten.js': 'sha256-VjvGKJxxbusrn/ubcSOIQEwiLrBag2tbENzJEzDqCGg=',
  'src/features/coach/text.js': 'sha256-n5T3DyX5x2m/pCTqSQ1kEE8rTSCjEU9O4Awje2Buv4M=',
  'src/features/coach/tipp.js': 'sha256-G703e/sVf2ZjeBged+6hEGI4mhRHyulRqnr2s5EZyPQ=',
  'src/features/coach/wende.js': 'sha256-kZfny4rA/u646+4dgcmW9WlYYfUfCM3vQII9pzcmFUw=',
  'src/features/einrichten/armee.js': 'sha256-9FMUWiK6vWJ891h3n9RSwWztr8m0R8LIDgVSc6G0jjg=',
  'src/features/einrichten/einrichten.js': 'sha256-rIlZh7fdhQyJbGAG1rs5eIxj2dVyWMR7Bpl5OLH+Oiw=',
  'src/features/erfolge/detail.js': 'sha256-BkUuFHrN8+fnkG5g2xHWKqGyb1Apdd4nIsCc4Yrf1Fw=',
  'src/features/erfolge/erfolge.js': 'sha256-+9HZ4Dq8d3TNRczWHWyYd0yGOCy4oiGGT7Z10nSooy0=',
  'src/features/erfolge/stand.js': 'sha256-cVPcps+1jH8gwqr+8FTFXBHELdrl3S/2W9rkHUxOutg=',
  'src/features/erfolge/text.js': 'sha256-d7LGindSBnWGvXZcH6toQdgFgRcU27khitTCMTFQSn0=',
  'src/features/erfolge/zeile.js': 'sha256-8fLzQ164MdscOKFAIlSWFQF/ttK3KA8h8T/kdPl1hIc=',
  'src/features/installieren/bilder.js': 'sha256-QO4eX4MmZJ6nIQ+0sjH/DcLLSnm6255L5M3K1t+QeV8=',
  'src/features/installieren/geraet.js': 'sha256-EfcJWgMp/PRX0N4OvJYx2EKeLusM9kdvUymQzCAFVfI=',
  'src/features/installieren/popup.js': 'sha256-Q8+4eB0iCDwCGOoP4W8+F2rPtFjMGzT8A7NZVBoOg2s=',
  'src/features/lernen/halten.js': 'sha256-e5WB5hZC086+DL3mSV/fwTxe/Amb6rEz7CcKbiy/X3o=',
  'src/features/lernen/lernen.js': 'sha256-vs/dB/PJyNJ4ZKmwANRtQYj16MDmoZ4avQCCkotKVPA=',
  'src/features/lernen/stand.js': 'sha256-KkzC+NLPQ1zS7UyfrX0vms2N0RPT/LCGMmR4fhplt8g=',
  'src/features/lernen/strategie.js': 'sha256-4KzTxHRgsq+bNbw/jonO4E6BZVCcuVTIZEKv+8ufmcE=',
  'src/features/lernen/strategieaufgabe.js': 'sha256-gyCnbS7DwuBJ74cnRolSw9ahhznSjo3e1YyIEwOOQV4=',
  'src/features/lernen/strategietext.js': 'sha256-ALPW/KQgoFBBoR5mfavnSRt80zt0jPNR0/2CyFyejqM=',
  'src/features/lernen/text.js': 'sha256-C9gRELEoQmxpO0EbMWzMEoEfG1FhyXR0XFjSKLFRDwM=',
  'src/features/lernen/uebung.js': 'sha256-l8gTpynwtfjdCQ8OhsSQFVw5q5pDlbBUk1nuaaVRTzA=',
  'src/features/menue/menue.js': 'sha256-bIIssOkmQm/Kr+V4YzI4wsgyQDtWD2YRkOLL5BYZGwM=',
  'src/features/partie/ablauf.js': 'sha256-pYl5etWMMvyzRThQPNIyo64m7tkI6gPgH49vohRXX5k=',
  'src/features/partie/ansicht.js': 'sha256-FVYVAMPdwnXIeXf1/suZK3IkYgXatsghshTyZ9YU76A=',
  'src/features/partie/beenden.js': 'sha256-kdNZy856Yh98zcVbUFX/9gRDN8ncZvCNtWsGsaejlwA=',
  'src/features/partie/coach.js': 'sha256-eA4JQ8pG4WISmCHcWum3VOhHC8iYEaSqe/+roDi5x+g=',
  'src/features/partie/ende.js': 'sha256-NndnuBfQhtAr9ot9T9zheJQb/UnWQFSVheAgXYVZtSw=',
  'src/features/partie/kneifen.js': 'sha256-gdnp/UxQfA2mpakJV+vxhR0VqPVsmOAP+HdyLehG2R4=',
  'src/features/partie/lohn.js': 'sha256-PUBSpjOLUP6hOJmGKGbkscHq0JBW6MUxwryuBQP4LxE=',
  'src/features/partie/neu.js': 'sha256-CIUhZ1gsId9PI1GJgxTI0wpx//V9QfnSNIvf+AOTQoI=',
  'src/features/partie/optionen.js': 'sha256-Pu8F320F+arRG6zL7JXUXt1/liw8h0JhTodNEkZFscA=',
  'src/features/partie/rueckfrage.js': 'sha256-XANzLa9uag5ycJK/eNh6Z/pIa/u+1HYD86gM8PnZ/Ds=',
  'src/features/partie/spruch.js': 'sha256-F8luEy7Nz+VGJDX/5Wu0m568DLfpGh1oJZ3TE3emDtk=',
  'src/features/partie/steuerung.js': 'sha256-5DTwHd9wXjOmxIi0dKJ9h19wGzBr8aSL9gUpshkKHdw=',
  'src/features/partie/uhr.js': 'sha256-WPYISYwQEXix2X7xT1GonvTwndlZfhuKN0JkVGPGKd8=',
  'src/features/partie/zufallsstart.js': 'sha256-wMsI/k7jjAzHoOwUhCVFfc9ekFtnXatF90bSMA+U1IQ=',
  'src/features/profil/elo.js': 'sha256-Lnw+KlhjToU2MoyhdZDLBdXUowXsz2SXM3gIQYT9wms=',
  'src/features/profil/kurve.js': 'sha256-OiDu6oowe3uHFjfDiNYMKzq1WiuS7ELGyGZFZihop5Q=',
  'src/features/profil/profil.js': 'sha256-mYixm1TPFzs/W3whNJ9z79zP3XaJIWTD4s5JBbhKYf8=',
  'src/features/raetsel/ansicht.js': 'sha256-yXyiwwZWKSlXfiE4ecNbN5iKXC9FGlLxvEAMOj5CRyM=',
  'src/features/raetsel/kalender.js': 'sha256-Y9I6cdeB2dz7JnfAP39RIiuXCAzsn3iuKlEmJ3GPZPg=',
  'src/features/raetsel/raetsel.js': 'sha256-L5OXQgk0dCMj01YYxv1hugLniLz0kueKkXqykpHYEv4=',
  'src/features/raetsel/steuerung.js': 'sha256-zWuDA2edT2ix7USaMDKoYvcBcxeny7Qdr7GmPMCWxUA=',
  'src/features/rueckblick/analyse.js': 'sha256-1wICCfOjJo2HXlgxZPifoiVtQIhBFeDBySJ43KQRnLs=',
  'src/features/rueckblick/ansicht.js': 'sha256-1Gig27ApjN8Dk/2KnnEyNXLv5WWfskEwHHC9aBI3d3Y=',
  'src/features/rueckblick/blaettern.js': 'sha256-/uRhsm/xh2FDA/WQs8lcmEDFSxyQHDO2w7yEWjteqQE=',
  'src/features/rueckblick/chance.js': 'sha256-RTEnOOnGSLbOVtrSGRJhTutl8Xrd0xKNTee3oAguNts=',
  'src/features/rueckblick/steuerung.js': 'sha256-x++Vafms4EBNSJqWta8cuxNNbhP1X1Ztq6WKsnhVpDg=',
  'src/features/shop/konto.js': 'sha256-pU4VuTNKVu5ZTDViLubEQ5P6/dcq8dRr/7tgyrHmBe8=',
  'src/features/shop/shop.js': 'sha256-DFeRS1LX4ZFh2U/ajtrrlXw6ADKPEgnZhBVqf/4yw2A=',
  'src/features/sprachwahl/sprachwahl.js': 'sha256-e+ezCMDxMgQRc8g2rMksdrQUBU5zR2o6sHOKvdBWd3Q=',
  'src/features/statistik/daten.js': 'sha256-TJ644RTfS6b2DqaoNHwUEBgVeLVmQrjvvFJ5l8LyP10=',
  'src/features/statistik/elo.js': 'sha256-wbBX5723nybfy89qjp5GQsgKyL/3WRChd7u2Vc1smkY=',
  'src/features/ton/schalter.js': 'sha256-hoHROmx/wvsfMfNdyrHtmISiZnzLUZfSW1lpV9eZLPI=',
  'src/features/update/neuigkeiten.js': 'sha256-QN4PMasu3B9aQeGbAhQEJU6xUxOwQC89YsAQ3B3DOXI=',
  'src/features/update/update.js': 'sha256-sVqr7Wszvq/b2Gg5ylfgtJjpQ5Ld8JMxWK04AOLXXzw=',
  'src/i18n/englisch.js': 'sha256-AD1Aw3nakrNV4x0ZLBJVT1Z5gc2qXyrXOkdQOl0FlU8=',
  'src/i18n/format.js': 'sha256-Tc03f0KpbnwEo0pPR7L4a6O3SNHUXKPMfK0PVuqd+Bo=',
  'src/i18n/seitentexte.js': 'sha256-Y1MLhGGQUU5goVeQOnHJVUWjqJwUOMl2E2cKJCdaxvI=',
  'src/i18n/sprache.js': 'sha256-qQsQZE8Tdo8WWAHmeKTBbkEj0RpOJ8GwaMNjwkDo1ro=',
  'src/lib/dom.js': 'sha256-yDc8OLtLx1fmQpgNvQ7kSEGs3U7h0gHYe7ZO83F5Efc=',
  'src/lib/elo.js': 'sha256-ogSZQ336hV+1fx2UZ8aStl8MQJnf5MWJlxwusg6f5Hw=',
  'src/lib/embla-carousel.js': 'sha256-WCsrFIrVcMscAkgF7VCSN9if5M1Q8nZomIiGZRU+CWw=',
  'src/lib/kronen.js': 'sha256-mjrJ+65URmvs325HGa6rBnEIUeUV33qe9JQ4CLPKPfM=',
  'src/lib/kurve.js': 'sha256-6kx0RaVcCH61IJZF6ln5ClRweAT7f4K7FjzkQF3UiEs=',
  'src/lib/zeit.js': 'sha256-LQkqFDrv2NWoc1o+eXA84iKDb+FMz1vOHFvxmWYl85s=',
  'src/lib/zufall.js': 'sha256-JQwmFL4uB6OtPZbPXE0aYyuul0m/skmgvadRmWpDK28=',
  'src/main.js': 'sha256-65C9IAvneOimTJYxfbUiW/5Voz9FTFcsNYDUF4kUmME=',
  'src/router.js': 'sha256-Swr0CXDKW/WA+2mBvHuJL6B4cxsTlBVQwnH3Imilo40=',
  'src/state/altbestand.js': 'sha256-2g3msVowFahQCbKEKNFanF6TJgZzL+IjquaeL+vS+hA=',
  'src/state/speicher.js': 'sha256-yT6+aZzRaEgEh1jV3kjIkkH3M8XEcpqPgieqMWqRyPE=',
  'src/state/zustand.js': 'sha256-DwgfTX8GLMgojjIsHHfxkTVHRxBDfX9jzXN0xF588as=',
  'src/ui/abzeichen.js': 'sha256-lUz0gUPxpWCx/k88Tg231021BrDvmt1mUrlMuPVkG7U=',
  'src/ui/aktionsleiste.js': 'sha256-2PqPiAb2h+eg9Sj63O5/McMR3+HQT/OK4pTto9Aq+TE=',
  'src/ui/ansicht.js': 'sha256-CychrfC9jxsYrW7ULwQYu0+RNdhR8GjZkWoaRagv3rw=',
  'src/ui/aussehen.js': 'sha256-ncX9QWhh60R7H/0WGSuU7KlUWrRezKhweennE7UrKKU=',
  'src/ui/auswahl.js': 'sha256-ndybWesr3w4sJfm04CJr8k8xC4dBi6jS1CUi64A+0H8=',
  'src/ui/beschriftung.js': 'sha256-1fajGEyseibc7Y8gZJse/XyUWh+7XOdSwBI8Zk1zVnc=',
  'src/ui/blase.js': 'sha256-ak0/psX1pmY7GFOU8vc+dJ34TlsYNyCl3mK+Mh+wrMM=',
  'src/ui/brett.js': 'sha256-SrNI6YSROnM1TD+5YMqUM+pwCOSLH0t0/eTUaT2/ucI=',
  'src/ui/dialog.js': 'sha256-H6kmlEvnzv6lwocTkp4TTPyXKnVGVWUHa1R8L4lR4qQ=',
  'src/ui/feldnamen.js': 'sha256-V8pPc2bYw1GE7f/Q2YKUFHb7Z3YHA8HNMan3+4R+rA8=',
  'src/ui/figuren.js': 'sha256-GQHAs/SVdhzRn9M6fjT6pWMSfAHOurRBiovn1CWgqCo=',
  'src/ui/gesicht.js': 'sha256-dN9Ss212ll4DoAlcRT0oC1ItlEL9Juh6hAQ1Qq1Pg0E=',
  'src/ui/kennzahlen.js': 'sha256-0VO1Cz19o6p/SLpDaQVn+FUT6o6aspZ2HWJjB93F380=',
  'src/ui/klaenge.js': 'sha256-BTQkVg7ctjiMWyHKy7GQ7Q/FtaGzzZ3a56AKixSVrYM=',
  'src/ui/lernbrett.js': 'sha256-mHh9WOpNP6FYq/nNFC53aqwRVsrXbDdNlQUlxBh4/H4=',
  'src/ui/muenze.js': 'sha256-hycz1C0I7DGCRSuz7kEOf1RVv+10Knvs4C3jJ4yqLyQ=',
  'src/ui/overlay.js': 'sha256-74dSSdsGOQEkohz6Ar+K8e9GoVsWXRKJHLLMepdldxU=',
  'src/ui/seiten.js': 'sha256-6viafyeJZIOrBEYL3dLzxTyAADt5VRq9k6OFgb/sUQY=',
  'src/ui/synth.js': 'sha256-9nT9XQKXhJDY1vbrckjb2uXqyFa+CaReFwrHbbDUwNo=',
  'src/ui/tabs.js': 'sha256-cTqqkuMVu1oQsL4pO3PjtodX+1pQiITDIDhtbwMjemA=',
  'src/ui/ton.js': 'sha256-60Ey+fpB2N1QwfJGM1CCHrU515WL/Kzp0h9gE2fQPBY=',
  'src/ui/zugklang.js': 'sha256-gQeJSo9SSiemXwqnWED6yDfMA7ikMOJg7txe6KJ6iyE=',
};
// release:end

// Beta und veröffentlichte App teilen sich eine Domain. Jede räumt nur ihre eigenen Speicher auf.
const BETA = location.pathname.includes('-beta/');
const VORSATZ = BETA ? 'beta-ic-' : 'ic-';
const SPEICHER = VORSATZ + VERSION;
const alteFassung = (name) => !BETA && name.startsWith('infinity-chess-'); // Speicher der ersten Fassung
const eigener = (name) => name.startsWith(VORSATZ) || alteFassung(name);

// Lädt eine Datei am Zwischenspeicher vorbei. Liefert der Server noch den alten Stand, passt die Prüfsumme nicht und
// die Installation scheitert als Ganzes. So mischen sich nie zwei Versionen; der Browser versucht es später wieder.
async function lade(speicher, pfad, integrity) {
  const antwort = await fetch(`${pfad}?v=${encodeURIComponent(VERSION)}`, {
    cache: 'reload',
    integrity,
  });
  if (!antwort.ok) throw new Error(`Nicht geladen: ${pfad}`);
  await speicher.put(pfad, antwort);
}

async function installiere() {
  const speicher = await caches.open(SPEICHER);
  await Promise.all(Object.entries(DATEIEN).map(([pfad, summe]) => lade(speicher, pfad, summe)));
  // Umstieg von der ersten Fassung ohne Knopf
  if ((await caches.keys()).some(alteFassung)) self.skipWaiting();
}

async function raeumeAuf() {
  const alte = (await caches.keys()).filter((name) => eigener(name) && name !== SPEICHER);
  // Für die Liste der Neuigkeiten: Hier wurde eine ältere Version ersetzt, siehe features/update/neuigkeiten.js
  if (alte.length) await (await caches.open(SPEICHER)).put('aktualisiert', new Response('ja'));
  await Promise.all(alte.map((name) => caches.delete(name)));
  await self.clients.claim();
}

const IMMER_NEU = /\/v\/\d+\//;

async function antworte(anfrage) {
  const speicher = await caches.open(SPEICHER);
  // v/<beliebig>/ ist nur eine immer neue Adresse für dieselbe Datei, siehe engine/rechner.js
  const immerNeu = IMMER_NEU.test(anfrage.url);
  const ziel =
    anfrage.mode === 'navigate' ? './' : immerNeu ? anfrage.url.replace(IMMER_NEU, '/') : anfrage;
  const antwort =
    (await speicher.match(ziel, { ignoreSearch: true })) ||
    (await fetch(immerNeu ? ziel : anfrage));
  // Importe gehen von der Adresse der Antwort aus. Neu verpackt gilt die angefragte statt der gespeicherten.
  return immerNeu ? new Response(antwort.body, antwort) : antwort;
}

self.addEventListener('install', (e) => e.waitUntil(installiere()));
self.addEventListener('activate', (e) => e.waitUntil(raeumeAuf()));
self.addEventListener('message', (e) => {
  if (e.data === 'aktivieren') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(antworte(e.request));
});
