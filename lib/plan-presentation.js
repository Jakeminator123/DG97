// 21 kontorsrum numrerade som dg97.se. 22 = konferensrum vid rum 21, 23 = konferensrum vid rum 8 och 9.
const OFFICE_ROOM_COUNT = 21;
const CONFERENCE_ROOM_IDS = [22, 23];

function getRoomCategory(room, publishedVacancy, conferenceRooms = []) {
  const roomId = Number(room?.rum);
  if (CONFERENCE_ROOM_IDS.includes(roomId) || room?.type === 'konferensrum' || conferenceRooms.includes(roomId)) {
    return 'conference';
  }
  if (!Number.isInteger(roomId) || roomId < 1 || roomId > OFFICE_ROOM_COUNT) return 'other';
  return publishedVacancy ? 'vacant' : 'office';
}

module.exports = { getRoomCategory, OFFICE_ROOM_COUNT, CONFERENCE_ROOM_IDS };
