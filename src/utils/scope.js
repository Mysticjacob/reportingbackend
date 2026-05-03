// Faculty / Program catalog and scoping helpers.
// Single source of truth for the two faculties and their programs.

const FACULTIES = {
  'Faculty of Information Communication and Technology': [
    'Business IT',
    'Information Technology',
    'Software Engineering',
  ],
  'Faculty of Design and Innovation': [
    'Graphic Design',
    'Creative Advertising',
  ],
};

function isValidFaculty(f) {
  return !!f && Object.prototype.hasOwnProperty.call(FACULTIES, f);
}

function isValidProgram(faculty, program) {
  if (!isValidFaculty(faculty)) return false;
  return FACULTIES[faculty].includes(program);
}

// Scope records that carry { faculty, program } for the caller's role:
//   - pl       : same faculty AND same program
//   - prl      : same faculty (any program)
//   - student  : same faculty AND same program (course visibility)
//   - lecturer : caller decides via lecturerId
function scopeForUser(items, user) {
  if (!user) return [];
  if (user.role === 'pl' || user.role === 'student') {
    return items.filter(r => {
      const f = r.faculty || null;
      const p = r.program || r.stream || null;
      if (user.faculty && f && f !== user.faculty) return false;
      if (user.program && p && p !== user.program) return false;
      return true;
    });
  }
  if (user.role === 'prl') {
    return items.filter(r => {
      const f = r.faculty || null;
      if (user.faculty && f && f !== user.faculty) return false;
      return true;
    });
  }
  return items;
}

module.exports = { FACULTIES, isValidFaculty, isValidProgram, scopeForUser };
