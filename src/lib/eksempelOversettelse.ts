// Oversettelse av eksempelsamtalene (norsk → engelsk).
// Bare tekst som er helt lik eksempelet, byttes. Har du endret en tekst, er den din, og den røres ikke.
// Navn (André, Sara …) står likt på begge språk.
import type { Scenario } from '#lib/types.ts';

const PAR: [string, string][] = [
	// Kaffen er for kald
	['Kaffen er for kald', 'The coffee is too cold'],
	['Johanna har nettopp fått kaffen sin, men kommer raskt tilbake til disken.', 'Johanna has just got her coffee, but quickly comes back to the counter.'],
	['André har nettopp fått kaffen sin, men kommer raskt tilbake til disken.', 'André has just got his coffee, but quickly comes back to the counter.'],
	['Unnskyld, denne kaffen er iskald! Den kan jeg ikke drikke.', "Excuse me, this coffee is ice cold! I can't drink this."],
	['Så leit! Skal jeg lage en ny til deg med en gang?', "I'm sorry! Shall I make you a new one right away?"],
	['Du tok kunden på alvor og tilbød en løsning med en gang.', 'You took the customer seriously and offered a solution right away.'],
	['Jeg kan varme den opp i mikroen.', 'I can heat it up in the microwave.'],
	['Vennlig, men en oppvarmet kaffe føles som en nødløsning.', 'Friendly, but reheated coffee feels like a stopgap.'],
	['Den skal være sånn. Vi serverer den kald.', "It's supposed to be like that. We serve it cold."],
	['Du avviste kunden. Hun føler seg ikke hørt.', "You dismissed the customer. She doesn't feel heard."],
	['Du avviste kunden. Han føler seg ikke hørt.', "You dismissed the customer. He doesn't feel heard."],
	['Ja takk, det hadde vært fint!', 'Yes please, that would be great!'],
	['Varme den opp? Nei takk, jeg vil heller ha pengene tilbake.', "Heat it up? No thanks, I'd rather have my money back."],
	['Er dette en spøk? Jeg vil ha pengene tilbake!', 'Is this a joke? I want my money back!'],

	// Retur uten kvittering
	['Retur uten kvittering', 'Return without a receipt'],
	['Mari kommer til kassa i klesbutikken med en genser i en pose.', 'Mari comes to the till in the clothes shop with a sweater in a bag.'],
	['Jeg vil levere tilbake denne genseren, men jeg finner ikke kvitteringen.', "I'd like to return this sweater, but I can't find the receipt."],
	['Det ordner vi. Betalte du med kort? Da kan jeg finne kjøpet for deg.', 'We can sort that out. Did you pay by card? Then I can find the purchase for you.'],
	['Du fant en løsning i stedet for å stoppe ved regelen.', 'You found a solution instead of stopping at the rule.'],
	['Ja, med bankkort. Så bra!', 'Yes, with my debit card. Great!'],
	['Uten kvittering kan jeg bare gi deg en tilgodelapp.', 'Without a receipt I can only give you store credit.'],
	['Riktig regel, men sjekk først om kjøpet kan finnes på kortet.', 'Right rule, but first check if the purchase can be found on the card.'],
	['En tilgodelapp? Jeg ville helst ha pengene tilbake.', "Store credit? I'd rather have my money back."],
	['Ingen kvittering, ingen retur.', 'No receipt, no return.'],
	['Kort og avvisende. Kunden føler seg mistenkt.', 'Short and dismissive. The customer feels suspected.'],
	['Da handler jeg ikke her igjen.', "Then I won't shop here again."],

	// Lang kø i kassa
	['Lang kø i kassa', 'Long queue at the till'],
	['Det er fredag ettermiddag, og bare én kasse er åpen. Per står fremst i køen.', "It's Friday afternoon, and only one till is open. Per is first in the queue."],
	['Jeg har stått her i ti minutter! Hvorfor er det bare én kasse åpen?', "I've been standing here for ten minutes! Why is only one till open?"],
	['Beklager ventetiden. Jeg ringer på en kollega som åpner en kasse til nå.', "Sorry for the wait. I'll call a colleague to open another till now."],
	['Du beklaget og gjorde noe med problemet med en gang.', 'You apologised and did something about the problem right away.'],
	['Greit, takk. Det setter jeg pris på.', 'Okay, thanks. I appreciate that.'],
	['Det er veldig travelt i dag, beklager.', "It's very busy today, sorry."],
	['Høflig, men kunden får ingen løsning.', 'Polite, but the customer gets no solution.'],
	['Ja, det ser jeg. Det hjelper ikke meg.', "Yes, I can see that. That doesn't help me."],
	['Det er ikke min feil at vi er for få på jobb.', "It's not my fault we're short-staffed."],
	['Du skyver ansvaret bort. Kunden blir mer sint.', 'You push the responsibility away. The customer gets angrier.'],
	['Så hvem sin feil er det da?', 'So whose fault is it, then?'],

	// Allergi på menyen
	['Allergi på menyen', 'Allergy on the menu'],
	['Sara bestiller lunsj i kafeen og peker på en salat i disken.', 'Sara is ordering lunch in the café and points at a salad in the counter.'],
	['Inneholder denne salaten nøtter? Jeg er allergisk.', "Does this salad contain nuts? I'm allergic."],
	['Jeg sjekker allergenlisten sammen med deg med en gang.', "I'll check the allergen list with you right away."],
	['Du gjettet ikke. Ved allergi skal du alltid sjekke.', "You didn't guess. With allergies, always check."],
	['Takk, det var fint at du sjekket.', 'Thanks, it was good that you checked.'],
	['Jeg tror ikke det, men jeg kan spørre kokken.', "I don't think so, but I can ask the chef."],
	['Bra at du vil spørre, men start ikke med å gjette.', "Good that you want to ask, but don't start by guessing."],
	['Ja, spør gjerne. Jeg vil være helt sikker.', 'Yes, please ask. I want to be completely sure.'],
	['Det står ikke noe om det, så det går sikkert fint.', "It doesn't say anything about it, so it's probably fine."],
	['Sikkert? Det holder ikke når jeg er allergisk.', "Probably? That's not good enough when I'm allergic."],

	// Bråkete hotellrom
	['Bråkete hotellrom', 'Noisy hotel room'],
	['Tor kommer til resepsjonen tidlig om morgenen. Han ser trøtt ut.', 'Tor comes to the reception early in the morning. He looks tired.'],
	['Rommet mitt er bråkete, og jeg fikk ikke sove. Jeg vil snakke med sjefen.', "My room is noisy, and I couldn't sleep. I want to speak to the manager."],
	['Det er leit at du ikke fikk sove. Jeg kan flytte deg til et stille rom nå, og jeg sier fra til lederen min.', "I'm sorry you couldn't sleep. I can move you to a quiet room now, and I'll let my manager know."],
	['Du viste forståelse, ga en løsning og tok klagen videre.', 'You showed understanding, offered a solution and passed the complaint on.'],
	['Et stille rom høres bra ut. Takk.', 'A quiet room sounds good. Thanks.'],
	['Sjefen er ikke her før klokka ti.', "The manager isn't here until ten."],
	['Sant, men du kan løse mye selv før sjefen kommer.', 'True, but you can solve a lot yourself before the manager arrives.'],
	['Så jeg må bare vente?', 'So I just have to wait?'],
	['Det er en by, det blir litt støy.', "It's a city, there's going to be some noise."],
	['Du avfeide klagen. Gjesten føler seg ikke hørt.', "You brushed off the complaint. The guest doesn't feel heard."],
	['Jeg betalte for en god natts søvn!', "I paid for a good night's sleep!"],

	// Bensinpumpen virker ikke
	['Bensinpumpen virker ikke', "The petrol pump doesn't work"],
	['Lise kommer inn på bensinstasjonen. Bilen står ved pumpe 4.', 'Lise comes into the petrol station. Her car is at pump 4.'],
	['Pumpe fire tar ikke kortet mitt. Jeg har dårlig tid!', "Pump four won't take my card. I'm in a hurry!"],
	['Beklager! Du kan fylle på pumpe fire nå, så betaler du her inne.', 'Sorry! You can fill up at pump four now and pay in here.'],
	['Rask løsning som sparer kunden for tid.', 'A quick solution that saves the customer time.'],
	['Perfekt, da gjør jeg det.', "Perfect, I'll do that."],
	['Prøv pumpe to, den pleier å virke.', 'Try pump two, it usually works.'],
	['Hjelpsomt, men kunden må flytte bilen.', 'Helpful, but the customer has to move the car.'],
	['Da må jeg flytte bilen. Greit.', 'Then I have to move the car. Fine.'],
	['Den har vært ødelagt hele uka.', "It's been broken all week."],
	['Ingen beklagelse og ingen løsning.', 'No apology and no solution.'],
	['Hvorfor står det ikke et skilt der, da?', "Why isn't there a sign, then?"]
];

// Små forskjeller skal ikke stoppe oversettelsen: mellomrom, store og små bokstaver,
// og tegnet til slutt («drikke» og «drikke.» regnes som samme tekst).
function nokkel(tekst: string): string {
	return tekst
		.trim()
		.replace(/\s+/g, ' ')
		.replace(/[.!?…]+$/, '')
		.toLowerCase();
}

const TIL_EN = new Map(PAR.map(([no, en]) => [nokkel(no), en]));
const TIL_NO = new Map(PAR.map(([no, en]) => [nokkel(en), no]));

// Én tekst: bytt hvis den er en kjent eksempeltekst, ellers la den være
export function oversettTekst(tekst: string, til: 'no' | 'en'): string {
	return (til === 'en' ? TIL_EN : TIL_NO).get(nokkel(tekst)) ?? tekst;
}

// Hele samtaler: tittel, situasjon, replikker, svar og tilbakemeldinger.
// Endrer bare der teksten faktisk blir en annen, så lagring og fanesynk ikke trigges uten grunn.
export function oversettEksempler(samtaler: Scenario[], til: 'no' | 'en') {
	const bytt = <T extends object, K extends keyof T>(o: T, felt: K) => {
		const gammel = o[felt] as unknown as string;
		const ny = oversettTekst(gammel, til);
		if (ny !== gammel) (o[felt] as unknown as string) = ny;
	};
	for (const s of samtaler) {
		bytt(s, 'tittel');
		bytt(s, 'situasjon');
		for (const steg of s.steg) {
			bytt(steg, 'kundeSier');
			for (const svar of steg.svar) {
				bytt(svar, 'tekst');
				bytt(svar, 'tilbakemelding');
			}
		}
	}
}
