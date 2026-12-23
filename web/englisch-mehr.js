// Grammatik: [Satz mit ___, richtig, falsch, falsch, Erklärung]
var GRAMMATIK = {
gegenwart: { name: "Gegenwart: works oder is working?", f: [
["The driver ___ every Monday to Rotterdam.", "drives", "is driving", "drive", "Bei Gewohnheiten (every Monday) steht die einfache Form, bei he/she/it mit -s."],
["Look! The lorry ___ at ramp two.", "is arriving", "arrives", "arrive", "Es passiert gerade jetzt, deshalb is + -ing."],
["Our company ___ in Aschaffenburg.", "is based", "bases", "is basing", "„to be based in“ heißt: hat seinen Sitz in."],
["We usually ___ the goods in the morning.", "load", "are loading", "loads", "usually zeigt eine Gewohnheit. Bei we gibt es kein -s."],
["I ___ to a customer at the moment.", "am talking", "talk", "talks", "at the moment heißt gerade jetzt, also am + -ing."],
["She ___ in the customs department.", "works", "work", "working", "He, she, it, das s muss mit."],
["They ___ the pallets right now.", "are checking", "check", "checks", "right now: gerade jetzt, also are + -ing."],
["The warehouse ___ at six o'clock every day.", "opens", "is opening", "open", "Feste Zeiten stehen in der einfachen Gegenwart."]]},
vergangenheit: { name: "Vergangenheit: did oder have done?", f: [
["We ___ the shipment yesterday.", "sent", "have sent", "send", "Mit yesterday steht die einfache Vergangenheit: send, sent."],
["I ___ your email yet.", "haven't read", "didn't read", "don't read", "yet (noch nicht) passt zu have + dritter Form."],
["The goods ___ last Friday.", "arrived", "have arrived", "arrive", "last Friday ist ein fester Zeitpunkt in der Vergangenheit."],
["We ___ with this supplier since 2020.", "have worked", "worked", "work", "since: Es hat 2020 begonnen und gilt bis heute, also have worked."],
["The driver ___ the wrong papers this morning at six.", "took", "has taken", "takes", "Fester Zeitpunkt, der vorbei ist: take, took."],
["___ you ever ___ a forklift?", "Have … driven", "Did … drove", "Do … driven", "ever (jemals) passt zu have + dritter Form."],
["Two days ago we ___ a complaint.", "received", "have received", "receive", "ago steht immer mit der einfachen Vergangenheit."],
["I ___ just ___ to the customer.", "have … spoken", "did … spoke", "am … spoken", "just (gerade eben) passt zu have + dritter Form: speak, spoke, spoken."]]},
zukunft: { name: "Zukunft: will oder going to?", f: [
["I ___ you back in ten minutes.", "will call", "called", "am call", "Spontane Zusagen macht man mit will."],
["Look at the traffic! The lorry ___ late.", "is going to be", "was", "is be", "Man sieht es schon kommen, also going to."],
["We ___ a new warehouse next year. It is already planned.", "are going to build", "built", "build will", "Ein fester Plan: going to."],
["Don't worry, I ___ you with the papers.", "will help", "helped", "helping", "Spontanes Angebot: will."],
["The ship ___ on Tuesday at 8 a.m., says the timetable.", "leaves", "left", "leaving", "Bei Fahrplänen nimmt man die einfache Gegenwart."],
["If it rains, we ___ the goods inside.", "will load", "would loaded", "loaded", "Im Hauptsatz nach if + Gegenwart steht will."],
["___ you please send me the invoice?", "Will", "Are", "Did", "Höfliche Bitte: Will you please … oder Could you please …"]]},
fragen: { name: "Fragen und Verneinung", f: [
["___ the driver speak English?", "Does", "Do", "Is", "Bei he/she/it fragt man mit does, das Verb verliert das -s."],
["Where ___ you work?", "do", "does", "are", "Bei you fragt man mit do."],
["We ___ deliver on Sundays.", "don't", "doesn't", "aren't", "we don't, aber he doesn't."],
["When ___ the goods arrive last week?", "did", "do", "were", "In der Vergangenheit fragt man mit did, das Verb bleibt in der Grundform."],
["He ___ know the address.", "doesn't", "don't", "isn't", "he doesn't + Grundform."],
["How ___ pallets do you have?", "many", "much", "long", "Zählbar: how many. Nicht zählbar: how much."],
["How ___ does the transport cost?", "much", "many", "often", "Nach dem Preis fragt man mit how much."],
["___ is responsible for customs?", "Who", "Where", "Which", "who heißt wer, where heißt wo."]]},
woerter: { name: "Kleine Wörter: in, on, at, since, for", f: [
["The meeting is ___ Monday.", "on", "in", "at", "Bei Tagen steht on."],
["Please be here ___ eight o'clock.", "at", "on", "in", "Bei Uhrzeiten steht at."],
["The internship starts ___ March.", "in", "on", "at", "Bei Monaten und Jahren steht in."],
["I have worked here ___ three years.", "for", "since", "from", "for nennt die Dauer, since den Anfang."],
["We have been waiting ___ nine o'clock.", "since", "for", "at", "since nennt den Zeitpunkt, an dem es begann."],
["Please send the papers ___ Friday at the latest.", "by", "until", "in", "by heißt: spätestens bis. until heißt: die ganze Zeit bis."],
["The goods go ___ lorry.", "by", "with", "on", "Verkehrsmittel: by lorry, by ship, by air."],
["Thank you ___ your help.", "for", "about", "to", "thank you for …"]]},
fallen: { name: "Typische Fehler", f: [
["I ___ your offer by Friday, please.", "need to receive", "become", "must to get", "become heißt werden. Bekommen heißt get oder receive."],
["The ___ of our department is Mrs Brown.", "head", "chef", "boss man", "chef heißt Koch. Der Chef ist boss, manager oder head."],
["Can you give me some ___?", "information", "informations", "an information", "information hat im Englischen keine Mehrzahl."],
["This lorry is ___ than the other one.", "bigger", "more big", "biger", "Kurze Wörter steigert man mit -er: big, bigger."],
["Our price is ___ than theirs.", "better", "gooder", "more good", "good, better, best."],
["I look forward to ___ from you.", "hearing", "hear", "heard", "Nach look forward to steht die -ing-Form."],
["The goods arrived ___.", "safely", "safe way", "safety", "Wie kamen sie an? Dafür braucht man das Wort mit -ly."],
["We ___ like to book a transport.", "would", "will", "are", "Ich möchte heißt I would like. I will heißt ich werde."]]}
};
// Gespräche: der andere sagt etwas (en/de), du wählst die passende Antwort. a: [richtig, falsch, falsch], w: warum
var GESPRAECHE = {
interview: { name: "Vorstellungsgespräch", rolle: "Du sprichst mit Mrs Brown von einer Spedition.", s: [
{ en: "Good morning. Please take a seat. Did you find us easily?", de: "Guten Morgen. Bitte nehmen Sie Platz. Haben Sie uns gut gefunden?", a: ["Good morning. Yes, thank you, it was easy to find.", "I am 1.80 metres tall.", "No seat, please."], w: "Smalltalk zu Beginn: kurz und freundlich antworten." },
{ en: "Could you tell me something about yourself?", de: "Könnten Sie mir etwas über sich erzählen?", a: ["Of course. I am training to be a freight forwarding agent.", "It is on the table.", "I will put you through."], w: "Nenne kurz, was du gerade machst." },
{ en: "Why are you interested in our company?", de: "Warum interessieren Sie sich für unsere Firma?", a: ["You offer international transport, and I would like to learn more about that.", "Because my alarm clock was broken.", "I don't know your company."], w: "Zeig, dass du dich informiert hast." },
{ en: "What are your strengths?", de: "Was sind Ihre Stärken?", a: ["I am reliable and I stay calm when things get busy.", "My car is very strong.", "I have two weaknesses at the gym."], w: "strengths sind persönliche Stärken." },
{ en: "Do you have any questions for me?", de: "Haben Sie noch Fragen an mich?", a: ["Yes. What would my tasks be?", "No. Goodbye.", "Yes. Where do you live?"], w: "Eine Frage zu den Aufgaben zeigt Interesse." },
{ en: "Thank you for coming. We will contact you next week.", de: "Danke, dass Sie gekommen sind. Wir melden uns nächste Woche.", a: ["Thank you for your time. I look forward to hearing from you.", "I contact you never.", "You are too late."], w: "Höflicher Abschluss." }]},
anruf: { name: "Kunde fragt nach seiner Sendung", rolle: "Du arbeitest in der Spedition und nimmst das Telefon ab.", s: [
{ en: "Hello, this is Tom Miller from ABC Trading.", de: "Hallo, hier ist Tom Miller von ABC Trading.", a: ["Good morning, Mr Miller. How can I help you?", "Who cares?", "I am fine, thanks for the order."], w: "Begrüßen und Hilfe anbieten." },
{ en: "I am calling about our shipment to Vienna.", de: "Ich rufe wegen unserer Sendung nach Wien an.", a: ["Could you give me the shipment number, please?", "Vienna is a nice city.", "Please call tomorrow."], w: "Zuerst brauchst du die Sendungsnummer." },
{ en: "Yes, it is four seven one one.", de: "Ja, sie lautet 4711.", a: ["Thank you. One moment, please. I will check that for you.", "That is wrong.", "How do you spell that?"], w: "Sag, dass du kurz nachsiehst." },
{ en: "Is everything all right?", de: "Ist alles in Ordnung?", a: ["The lorry is stuck in traffic. It will arrive about two hours late.", "Yes, I had lunch.", "The lorry is blue."], w: "Problem ehrlich nennen und die neue Zeit angeben." },
{ en: "Oh no. We need the goods today.", de: "Oh nein. Wir brauchen die Ware heute.", a: ["I am sorry for the delay. It will still arrive this afternoon.", "That is your problem.", "Then buy new goods."], w: "Entschuldigen und beruhigen." },
{ en: "All right. Please keep me informed.", de: "In Ordnung. Bitte halten Sie mich auf dem Laufenden.", a: ["Of course. I will call you as soon as the lorry arrives.", "I will keep it.", "No, thank you."], w: "keep me informed heißt: Halten Sie mich auf dem Laufenden." }]},
angebot: { name: "Preisanfrage", rolle: "Ein Kunde möchte einen Transport buchen.", s: [
{ en: "We need a quotation for a transport to Milan.", de: "Wir brauchen ein Angebot für einen Transport nach Mailand.", a: ["Certainly. What kind of goods are they?", "Milan is in Italy.", "We don't like quotations."], w: "Frag nach den Angaben zur Ware." },
{ en: "Machine parts. Eight pallets.", de: "Maschinenteile. Acht Paletten.", a: ["What are the dimensions and the gross weight?", "Eight is enough.", "How old are they?"], w: "Für den Preis brauchst du Maße und Bruttogewicht." },
{ en: "Euro pallets, 400 kilograms each.", de: "Europaletten, je 400 Kilogramm.", a: ["Are the pallets stackable?", "Are the pallets hungry?", "Is that a lot?"], w: "Stapelbar oder nicht verändert die Lademeter." },
{ en: "No, they are not.", de: "Nein, sind sie nicht.", a: ["When should we collect the goods?", "When were you born?", "Why not?"], w: "Als Nächstes klärst du den Abholtermin." },
{ en: "Next Wednesday, if possible.", de: "Nächsten Mittwoch, wenn möglich.", a: ["That is possible. I will send you our quotation by email today.", "Wednesday is closed forever.", "I send it last week."], w: "Termin bestätigen und sagen, wann das Angebot kommt." }]},
fahrer: { name: "Fahrer an der Rampe", rolle: "Ein ausländischer Fahrer kommt zu dir ins Lager.", s: [
{ en: "Hello. I have a delivery for you.", de: "Hallo. Ich habe eine Lieferung für Sie.", a: ["Hello. Can I see your papers, please?", "Hello. Can I drive your lorry?", "I have no hunger."], w: "Zuerst die Papiere ansehen." },
{ en: "Here is the consignment note.", de: "Hier ist der Frachtbrief.", a: ["Thank you. Please go to loading ramp three.", "Thank you. Please go home.", "I don't read."], w: "Rampe zuweisen." },
{ en: "Where can I park until then?", de: "Wo kann ich bis dahin parken?", a: ["You can wait in the car park on the left.", "You can wait since Monday.", "In the office, please."], w: "on the left heißt links." },
{ en: "One box is damaged. What should we do?", de: "Ein Karton ist beschädigt. Was sollen wir tun?", a: ["I will take a photo and write it on the consignment note.", "Nobody will see it.", "Throw it away quickly."], w: "Sichtbare Schäden sofort bei der Ablieferung festhalten." },
{ en: "I need a signature, please.", de: "Ich brauche bitte eine Unterschrift.", a: ["Of course. Here you are. Have a safe trip!", "I never sign.", "My signature is at home."], w: "Have a safe trip heißt gute Fahrt." }]}
};
// Vorstellungsgespräch auf Deutsch: [Frage, Tipp]
var INTERVIEW = [
["Erzählen Sie etwas über sich.", "Ein bis zwei Minuten: Was hast du vorher gemacht, was machst du jetzt, warum Spedition? Keine Aufzählung des ganzen Lebenslaufs."],
["Warum haben Sie sich bei uns beworben?", "Schau vorher auf die Internetseite. Nenne eine Sache, die nur zu dieser Firma passt, zum Beispiel Länder, Verkehre oder Kunden."],
["Warum machen Sie eine Umschulung?", "Sag ehrlich und positiv, warum du dich verändern wolltest. Nicht über den alten Arbeitgeber schimpfen."],
["Warum Spedition und Logistik?", "Was gefällt dir daran? Zum Beispiel organisieren, telefonieren, Lösungen finden, internationale Kontakte."],
["Was sind Ihre Stärken?", "Nenne zwei oder drei und zu jeder ein kurzes Beispiel aus Beruf oder Familie."],
["Was sind Ihre Schwächen?", "Eine echte, aber harmlose Schwäche, und was du dagegen tust. Zum Beispiel: Ich schreibe mir Aufgaben auf, damit ich nichts vergesse."],
["Was wissen Sie über unser Unternehmen?", "Drei Dinge reichen: Was macht die Firma, wo sitzt sie, wen beliefert sie?"],
["Was haben Sie in der Umschulung bisher gelernt?", "Nenne Themen, die zur Stelle passen, zum Beispiel Lademeter berechnen, Frachtbrief ausfüllen, Zollverfahren."],
["Wie gehen Sie mit Stress um?", "Beschreibe eine Situation: Was war los, wie hast du sortiert, was kam heraus?"],
["Ein LKW kommt zu spät und der Kunde ist wütend. Was machen Sie?", "Zuhören, entschuldigen, beim Fahrer oder Frachtführer nachfragen, neue Zeit nennen und sich wieder melden."],
["Wie sind Ihre Englischkenntnisse?", "Ehrlich einschätzen. Du kannst sagen, dass du gerade Fachenglisch lernst und welche Gespräche du schon schaffst."],
["Wie gut kennen Sie sich mit Word, Excel und Outlook aus?", "Sag konkret, was du damit schon gemacht hast, zum Beispiel Tabellen, Serienbriefe oder Präsentationen."],
["Wann können Sie anfangen, und wie lange dauert das Praktikum?", "Halte die Daten bereit. Du findest sie unter Bewerbungen › Meine Daten."],
["Wie kommen Sie zur Arbeit?", "Kurz und klar: Auto, Zug oder Fahrrad, und wie lange es dauert."],
["Haben Sie noch Fragen an uns?", "Immer zwei Fragen vorbereiten: Wie sieht ein normaler Tag aus? Wer betreut mich? Welche Abteilungen lerne ich kennen?"],
["Planen Sie noch Kinder? Sind Sie krank?", "Solche Fragen sind in der Regel nicht erlaubt. Du kannst höflich sagen, dass das für die Arbeit keine Rolle spielt."]
];
