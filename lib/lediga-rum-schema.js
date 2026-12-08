// ItemList med ett Offer per publicerat ledigt rum på /lediga-rum.
// Priser anges i SEK per månad och är alltid exkl. moms (valueAddedTaxIncluded: false).
// Inga hyresgäster eller interna uppgifter. Tom lista ger null, så ingen tom ItemList publiceras.

function buildRoomOffersJsonLd(rooms, { pageUrl, sellerId } = {}) {
  if (!Array.isArray(rooms) || rooms.length === 0) return null;
  const items = rooms
    .filter(room => Number.isInteger(room.id) && Number.isFinite(room.sizeSqm) && Number.isFinite(room.monthlyPrice) && room.monthlyPrice > 0)
    .map((room, index) => {
      const isFuture = room.availability === 'from' && room.availableFrom;
      const seller = sellerId ? { '@id': sellerId } : undefined;
      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Offer',
          '@id': `${pageUrl}#rum-${room.id}`,
          url: `${pageUrl}#rum-${room.id}`,
          name: `Kontorsrum ${room.id}, ${room.sizeLabel}`,
          description: `Privat, låsbart kontorsrum på Drottninggatan 97 i Vasastan, ${room.sizeLabel}. Månadshyra exkl. moms, all-inclusive.`,
          price: room.monthlyPrice,
          priceCurrency: 'SEK',
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: room.monthlyPrice,
            priceCurrency: 'SEK',
            valueAddedTaxIncluded: false,
            unitCode: 'MON',
            unitText: 'månad',
          },
          availability: isFuture ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
          ...(isFuture ? { availabilityStarts: room.availableFrom } : {}),
          ...(seller ? { seller } : {}),
          itemOffered: {
            '@type': 'Service',
            name: `Kontorsrum ${room.id} hos DG97`,
            serviceType: 'Kontorshotell',
            ...(seller ? { provider: seller } : {}),
          },
        },
      };
    });
  if (items.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${pageUrl}#lediga-rum`,
    name: 'Lediga kontorsrum hos DG97 i Vasastan',
    numberOfItems: items.length,
    itemListElement: items,
  };
}

module.exports = { buildRoomOffersJsonLd };
