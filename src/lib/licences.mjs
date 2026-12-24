/** What each casino says about its licence, and what we could confirm. */
export const LICENCE_STATUS = {
    unlicensed: { label: 'Says it has none', tone: 'red' },
    doubt: { label: 'Claim in doubt', tone: 'amber' },
    foreign: { label: 'Foreign licence claimed', tone: 'mint' },
    none: { label: 'No record found', tone: 'grey' },
};

const LICENCES = {
    '12play': ['doubt', 'Stated Montenegro licence is hard to square with Montenegrin law'],
    '1xbet': ['foreign', 'Says it holds licences in many markets, none of them Malaysian'],
    '20-bet': ['none', 'No regulator record we could check'],
    '96m': ['doubt', 'Stated licence names the old Curaçao regulator'],
    'bc-game': ['doubt', 'Reports on who runs it still conflict'],
    bearbrick888: ['unlicensed', 'Says it is not licensed'],
    bizzo: ['none', 'No regulator record we could check'],
    'bk-8': ['doubt', 'Public sources disagree on its licence'],
    'coin-casino': ['none', 'No independent record found'],
    'dragon-slots': ['none', 'No independent record found'],
    god55: ['foreign', 'Says Anjouan licence ALSI-202509037-FI1'],
    'j8-de': ['none', 'No independent record found'],
    jk8: ['doubt', 'Says PAGCOR, but gave no licence number'],
    kk8: ['doubt', 'Master licence reported expired in August 2024'],
    m88: ['none', 'No independently confirmed record'],
    mamak24: ['doubt', 'Curaçao has ended the master licence system it cites'],
    maxim88: ['unlicensed', 'Says it is not licensed'],
    mb8: ['doubt', 'Cites a PAGCOR category due to end in 2024'],
    me88: ['foreign', 'Says Anjouan licence ALSI-202606029-FI1'],
    megapari: ['none', 'No independent record found'],
    melbet: ['foreign', 'Its rules name a Curaçao company and licence'],
    roobet: ['doubt', 'Records name more than one company and licence'],
    'shuffle-com': ['foreign', 'One third-party check lists a Curaçao licence'],
    stake: ['foreign', 'Names a Curaçao licence, reportedly granted with conditions'],
    vave: ['none', 'No independent record found'],
    we88: ['foreign', 'Says Anjouan licence ALSI-202410012-FI1'],
    'wsm-casino': ['none', 'No independent record found'],
};

export function licenceOf(slug) {
    const [status, note] = LICENCES[slug] || ['none', 'No independent record found'];
    return { status, note, ...LICENCE_STATUS[status] };
}
