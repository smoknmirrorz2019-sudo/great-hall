// Tech Complex wing: copy for the Tech Complex lobby and the Hangar. Plain text only, no prices or buy language.
export const TECH = {
  door: 'TECH COMPLEX',
  sign: 'TECH COMPLEX',
  hangarSign: 'HANGAR'
};

export const TECH_ROOMS = [
  {
    id: 'tech',
    name: 'Tech Complex',
    short: 'Tech Complex',
    color: 'light',
    kicker: 'Tech Complex \u00b7 Lobby',
    title: 'Tech Complex',
    lede: 'Through the west door of the Great Hall, the marble gives way to brushed white panels and light-blue glow lines. This is the working side of the Mothership, where the machines live. Follow the orange stripe to the Hangar.',
    status: 'Wing open',
    sections: [
      { h: 'What is here', p: ['The lobby runs straight to the Hangar doors. More labs will open off this corridor as the complex grows.'] }
    ],
    tour: 'The Tech Complex: the working side of the Mothership. The Hangar is straight ahead.'
  },
  {
    id: 'hangar',
    name: 'The Hangar',
    short: 'Hangar',
    color: 'orange',
    kicker: 'Tech Complex \u00b7 Hangar',
    title: 'The Hangar',
    lede: 'A great arched hangar with a polished concrete floor and rows of high-bay lights, home to the house fleet: fifty-seven vehicles from Marshall\u2019s own designs, modelled in 3D. Click any vehicle to see its name.',
    status: 'Showroom',
    sections: [
      { h: 'The flight line', p: ['Up front, the flyers hover on their stands: the pod flying car, the quad-rotor eVTOL, the winged air taxi and the winged eVTOL jet. Behind them the four hovercraft ride a hand\u2019s width above the floor.'] },
      { h: 'The depot', p: ['Coaches, buses, the car hauler, tow and flatbed trucks, land-yacht and expandable RVs, limo vans and box trucks, parked nose to tail along the centre aisle.'] },
      { h: 'The motor pool', p: ['At the back, the cars in herringbone rows: sedans, wagons, convertibles, minivans, pickups, campers and the little city minis.'] }
    ],
    credit: 'Vehicle designs by Marshall Robertson, made in OpenArt and turned into 3D models.',
    tour: 'The Hangar: fifty-seven vehicles, flyers up front. Click any vehicle to see its name.'
  }
];
