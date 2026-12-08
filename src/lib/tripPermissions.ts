interface TripLike {
  createdBy?: string | { _id?: string; id?: string; userId?: string } | null;
  adminId?: string;
  members?: Array<{
    userId?: string;
    _id?: string;
    id?: string;
    email?: string;
    role?: string;
  }>;
}

interface UserLike {
  _id?: string;
  id?: string;
  userId?: string;
  firebaseUid?: string;
  email?: string;
  role?: string;
}

export function isUserTripAdmin(
  trip?: TripLike | null,
  user?: UserLike | null,
): boolean {
  if (!trip || !user) return false;

  const currentUserId = user._id || user.id || user.userId;
  const currentFirebaseUid = user.firebaseUid;

  const creatorId =
    typeof trip.createdBy === 'object' && trip.createdBy !== null
      ? trip.createdBy._id || trip.createdBy.id || trip.createdBy.userId
      : trip.createdBy;

  if (
    creatorId &&
    (creatorId === currentUserId ||
      (currentFirebaseUid && creatorId === currentFirebaseUid))
  ) {
    return true;
  }

  if (
    trip.adminId &&
    (trip.adminId === currentUserId ||
      (currentFirebaseUid && trip.adminId === currentFirebaseUid))
  ) {
    return true;
  }

  if (Array.isArray(trip.members)) {
    const member = trip.members.find((m) => {
      const mId = m.userId || m._id || m.id;
      return (
        (currentUserId && mId === currentUserId) ||
        (currentFirebaseUid && mId === currentFirebaseUid) ||
        (user.email &&
          m.email &&
          m.email.toLowerCase() === user.email.toLowerCase())
      );
    });
    if (member && member.role === 'admin') {
      return true;
    }
  }

  if (user.role === 'admin') {
    return true;
  }

  return false;
}

export function isUserTripEditor(
  trip?: TripLike | null,
  user?: UserLike | null,
): boolean {
  if (!trip || !user) return false;
  if (isUserTripAdmin(trip, user)) return true;

  const currentUserId = user._id || user.id || user.userId;
  const currentFirebaseUid = user.firebaseUid;

  if (Array.isArray(trip.members)) {
    const member = trip.members.find((m) => {
      const mId = m.userId || m._id || m.id;
      return (
        (currentUserId && mId === currentUserId) ||
        (currentFirebaseUid && mId === currentFirebaseUid) ||
        (user.email &&
          m.email &&
          m.email.toLowerCase() === user.email.toLowerCase())
      );
    });
    if (member) {
      return member.role !== 'viewer';
    }
  }

  return false;
}
