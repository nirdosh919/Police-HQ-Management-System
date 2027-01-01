import {
  blank,
  day,
  shift,
  states,
  priorities,
  categories,
  channels,
  prefix,
  done,
  type Entry,
  type Fields,
  type Kind,
  type ItemMap,
  type Data,
  type Log,
} from "./model";

const stations = [
  "Central",
  "Civil Lines",
  "North Park",
  "Lake View",
  "MG Road",
  "South Gate",
  "Riverside",
  "East Market",
];
const first = [
  "Aarav",
  "Neha",
  "Rohit",
  "Priya",
  "Ankit",
  "Anita",
  "Vikram",
  "Kiran",
  "Nisha",
  "Arjun",
  "Rahul",
  "Riya",
  "Nikhil",
  "Meera",
  "Aditya",
  "Isha",
  "Sameer",
  "Tanvi",
  "Amit",
  "Sanjay",
  "Ravi",
  "Kavita",
  "Tara",
  "Pooja",
];
const last = [
  "Joshi",
  "Sharma",
  "Verma",
  "Shah",
  "Yadav",
  "Rao",
  "Singh",
  "Kumar",
  "Das",
  "Kapoor",
  "Patel",
  "Mehta",
  "Malik",
  "Sen",
  "Sinha",
  "Jain",
  "Gupta",
  "Nair",
  "Dasgupta",
  "Mishra",
  "Dutta",
  "Chopra",
  "Pandey",
  "Khan",
];
const subjects = [
  [
    "Mobile phone stolen",
    "Two-wheeler theft",
    "Bag missing from bus stop",
    "Bicycle stolen from parking",
    "Theft at retail shop",
    "Wallet stolen in market",
  ],
  [
    "Online payment fraud",
    "Social media impersonation",
    "Suspicious payment link",
    "Unauthorised online purchase",
    "Email account misuse",
    "Online shopping scam",
  ],
  [
    "Rental deposit dispute",
    "Bank cheque fraud",
    "Fake job offer",
    "Insurance fraud report",
    "Incorrect billing complaint",
    "Property document fraud",
  ],
  [
    "Illegal parking",
    "Traffic signal malfunction",
    "Road obstruction",
    "Unsafe driving report",
    "Parking near school gate",
    "Blocked pedestrian crossing",
  ],
  [
    "Noise disturbance",
    "Lost documents",
    "Neighbourhood dispute",
    "Streetlight outage",
    "Public nuisance",
    "Missing identity card",
  ],
];
const tasks = [
  "Review station report",
  "Call complainant for an update",
  "Schedule a follow-up visit",
  "Check submitted documents",
  "Prepare case summary",
  "Confirm contact details",
  "Review officer notes",
  "Coordinate station handover",
  "Request incident report",
  "Review closure request",
];
export function seed(anchor: string): Data {
  let s = 371;
  function random(n: number) {
    s = (s * 16807) % 2147483647;
    return Math.floor((s / 2147483647) * n);
  }
  const today = day(anchor),
    items: ItemMap = {},
    logs: Log[] = [];
  const at = (back: number, fraction = 0.5) => {
    const midnight = Date.parse(shift(today, -back) + "T00:00:00+05:30");
    const length = back === 0 ? +new Date(anchor) - midnight : 86400000;
    return new Date(midnight + Math.floor(length * fraction)).toISOString();
  };
  const key = (k: Kind, n: number) => prefix[k] + "-" + (1001 + n);
  function add(
    kind: Kind,
    n: number,
    created: string,
    fields: Partial<Fields>,
  ): Entry {
    let row = {
      ...blank(kind),
      kind,
      id: key(kind, n),
      created,
      updated: created,
      closed: "",
      ...fields,
    };
    items[row.id] = row;
    return row;
  }
  const stationId = (i: number) => key("Station", i % 8);
  const officerId = (i: number) => key("Officer", (i % 8) + random(5) * 8);
  for (let i = 0; i < 8; i++)
    add("Station", i, at(80), {
      title: stations[i],
      address: 12 + 2 * i + ", " + stations[i] + " Road",
      email: "desk" + (i + 1) + "@example.test",
    });
  for (let i = 0; i < 40; i++)
    add("Officer", i, at(75), {
      title:
        first[(i * 7 + 6) % 24] +
        " " +
        last[(i * 5 + Math.floor(i / 24) + 4) % 24],
      station: stationId(i),
      rank: [
        "Inspector",
        "Sub-Inspector",
        "Assistant Sub-Inspector",
        "Head Constable",
        "Constable",
      ][Math.floor(i / 8)],
      status: i % 9 === 0 ? "On leave" : i % 4 === 1 ? "Off duty" : "On duty",
      email: "officer" + (i + 1) + "@example.test",
    });
  for (let i = 0; i < 480; i++)
    add("Citizen", i, at(70), {
      title: first[i % 24] + " " + last[(i * 7 + Math.floor(i / 24) + 1) % 24],
      email: "citizen" + (i + 1) + "@example.test",
    });
  const count = [
    33, 45, 32, 41, 49, 39, 48, 42, 34, 38, 44, 39, 43, 37, 46, 49, 24, 39, 33,
    54, 42, 31, 48, 43, 64, 51, 38, 47, 41, 64,
  ];
  const finished = [
    17, 20, 29, 32, 39, 23, 33, 36, 28, 34, 37, 26, 33, 26, 32, 38, 12, 22, 21,
    34, 25, 18, 25, 32, 42, 27, 21, 32, 27, 40,
  ];
  const recent: [
    [number, number, number, string, string, string],
    ...[number, number, number, string, string, string][],
  ] = [
    [1, 0, 1, "High", "New", "Online payment fraud"],
    [0, 1, 2, "Medium", "In progress", "Two-wheeler theft"],
    [4, 2, 3, "Low", "Resolved", "Noise disturbance"],
    [3, 3, 4, "Medium", "Under review", "Illegal parking"],
    [2, 4, 5, "High", "In progress", "Property document fraud"],
    [0, 5, 6, "Low", "New", "Mobile phone stolen"],
  ];
  const all: Entry[] = [],
    pending: Entry[] = [],
    byDate: Entry[][] = [];
  let idx = 0;
  for (let i = 0; i < count.length; i++) {
    const back = count.length - 1 - i;
    byDate.push([]);
    for (let j = 0; j < count[i]; j++) {
      const rev = count[i] - 1 - j;
      const rec = back === 0 ? recent[rev] : undefined;
      const rand = random(100),
        category = rec
          ? rec[0]
          : rand < 33
            ? 0
            : rand < 57
              ? 1
              : rand < 76
                ? 2
                : rand < 90
                  ? 3
                  : 4;
      const st = rec ? rec[1] : random(8),
        title = rec ? rec[5] : subjects[category][random(6)];
      const contact = key("Citizen", rec ? rec[2] : random(480));
      const row = add("Complaint", idx++, at(back, (j + 0.5) / count[i]), {
        title,
        station: stationId(st),
        officer:
          rec?.[4] === "New" || (!rec && random(8) === 0) ? "" : officerId(st),
        contact,
        source: channels[random(channels.length)],
        category: categories[category],
        priority: rec ? rec[3] : priorities[random(3)],
        status: rec ? rec[4] : states.Complaint[1 + random(2)],
        address: stations[st] + " area, Sector " + (random(12) + 1),
        description: rec
          ? [
              "The complainant reported an unfamiliar transaction after receiving a payment request. A copy of the payment receipt was offered for review.",
              "A parked scooter was reported missing from the shopping complex. The owner provided a description and the last known parking location.",
              "A resident reported loud music near the neighbourhood park. The station desk confirmed the disturbance had ended.",
              "Vehicles parked at the gate have restricted access to a residential lane. The request has been forwarded for review.",
              "The applicant reported conflicting details in a set of property documents. A follow-up has been requested.",
              "A phone was reported missing after a visit to the main market.",
            ][rev]
          : title +
            " reported in the " +
            stations[st] +
            " area. The citizen requested an update from the station desk.",
      });
      all.push(row);
      byDate[i].push(row);
      if (!rec) pending.push(row);
      if (row.status === "Resolved") row.updated = row.closed = at(back, 0.993);
    }
    for (let j = 0; j < finished[i] - (back === 0 ? 1 : 0); j++) {
      const [r] = pending.splice(Math.min(random(80), pending.length - 1), 1);
      r.status = "Resolved";
      r.updated = r.closed = at(back, 0.999);
    }
  }
  const caseCounts = [
    4, 5, 7, 6, 4, 7, 9, 4, 5, 6, 7, 5, 9, 4, 6, 5, 8, 4, 6, 9, 4, 7, 6, 4, 8,
    5, 8, 9, 5, 9,
  ];
  let caseIdx = 0;
  for (let n = 0; n < caseCounts.length; n++) {
    const batch = byDate[n]
      .filter((r) => r.status !== "New" && r.officer)
      .sort((a, b) => Number(!!a.closed) - Number(!!b.closed));
    for (const c of batch.slice(0, caseCounts[n])) {
      const i = caseIdx++;
      add("Case", i, c.created, {
        title: c.title,
        contact: c.contact,
        station: c.station,
        officer: c.officer,
        parent: c.id,
        priority: c.priority,
        category: c.category,
        status: states.Case[random(3)],
        description: "Station review for " + c.id + ". " + c.description,
        address: c.address,
        due: shift(today, 1 + random(28)),
      });
    }
  }
  for (let i = 0; i < 54; i++) {
    const c = items[key("Case", i + 25)] || all[i];
    const age =
      i < 16
        ? 15
        : [
            13, 12, 12, 12, 11, 11, 10, 10, 10, 10, 9, 9, 8, 8, 8, 8, 7, 7, 7,
            7, 6, 6, 6, 5, 5, 4, 4, 4, 4, 3, 3, 3, 2, 1, 1, 1, 0, 0,
          ][i - 16];
    const r = add("Task", i, at(age, 0.91 + i / 700), {
      title: tasks[(i * 7) % 10],
      station: c.station,
      parent: c.id,
      officer: c.officer,
      priority: priorities[random(3)],
      status: i < 16 ? "Completed" : states.Task[random(2)],
      due: shift(today, i < 16 ? 0 : i < 20 ? -1 : i < 26 ? 0 : random(14) + 1),
    });
    if (done(r.status)) r.updated = r.closed = at(0, 0.99999);
  }
  for (const r of all.slice(-18).reverse()) {
    logs.push({
      id: r.id,
      by: "Intake desk",
      message: "Created complaint · " + r.title,
      at: r.created,
    });
  }
  return {
    items,
    logs,
    profile: {
      name: "Arjun Singh",
      desk: "HQ Administrator",
      station: "",
      read: "",
    },
  };
}
