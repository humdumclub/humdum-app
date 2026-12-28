/* The questions in "Do you know me?". Also used to make a saved copy readable. */
window.HumQuestions=[
["l1","light","food","pick","Perfect Sunday breakfast?",[["Poha","poha"],["Masala dosa","dosa"],["Aloo paratha","paratha"],["Skip it, sleep in","sleep"]]],
["l2","light","comfort","pick","It's raining. What's the plan?",[["Chai and pakoda","chai"],["Walk in it","umbrella"],["Movie under a blanket","movie"],["Complain about traffic","traffic"]]],
["l3","light","habits","pick","A chore you'd happily do forever?",[["Dishes","dishes"],["Laundry","laundry"],["Groceries","groceries"],["Cooking","cooking"]]],
["l4","light","whatif","two","Mountains or beach?",[["Mountains","mountains"],["Beach","beach"]]],
["l5","light","habits","pick","Wedding function you live for?",[["Haldi","haldi"],["Sangeet","dhol"],["The food","thali"],["Leaving early","door"]]],
["l6","light","peeves","pick","Biggest pet peeve?",[["Loud chewing","chew"],["Late replies","late"],["Wet towel on the bed","towel"],["Last-minute plan changes","plan"]]],
["l7","light","whatif","pick","Superpower of choice?",[["Teleport","teleport"],["Pause time","pause"],["Read minds","mind"],["Never get tired","battery"]]],
["l8","light","us","pick","Phone at 1%. Who do you call?",[["My partner","heart"],["Mom","homeheart"],["Best friend","friends"],["No one, let it die","deadbat"]]],
["l9","light","food","two","Chai or coffee?",[["Chai","chai"],["Coffee","coffee"]]],
["l10","light","habits","scale","How much do you love dancing at weddings?",[["Not at all"],["A little"],["Quite a bit"],["First on the floor"]]],
["c1","cozy","comfort","pick","Bad day fix?",[["Food delivery","scooter"],["Long drive","road"],["Silent cuddle","cuddle"],["Rant session","rant"]]],
["c2","cozy","comfort","pick","When you're sick, you want…",[["Khichdi and fussing","khichdi"],["To be left alone","dnd"],["Check-ins every hour","checkin"],["To pretend you're fine","grin"]]],
["c3","cozy","memories","pick","From our first date, what do you remember most?",[["The place","pin"],["What we wore","shirt"],["The food","plate"],["How nervous we were","nervous"]]],
["c4","cozy","memories","scale","How much do you miss your hometown?",[["Not at all"],["A little"],["Quite a bit"],["All the time"]]],
["c5","cozy","us","pick","Best part of our weekends?",[["Lazy mornings","lazybed"],["Eating out","shop"],["Seeing friends","friends3"],["Doing nothing together","sofa"]]],
["c6","cozy","us","pick","How do you like a surprise?",[["Planned for weeks","calcheck"],["Totally spontaneous","confetti"],["Small and everyday","flower"],["No surprises, please","stop"]]],
["c7","cozy","habits","scale","How much do you enjoy hosting guests?",[["Not at all"],["A little"],["Quite a bit"],["Every weekend, please"]]],
["d1","deep","us","pick","What makes you feel most loved?",[["Kind words","words"],["Time together","clock"],["Help with things","broom"],["A hug","hug"]]],
["d2","deep","whatif","pick","Your biggest worry about the future?",[["Money","coins"],["Family's health","healthheart"],["Career","briefcase"],["Us drifting apart","boats"]]],
["d3","deep","whatif","pick","We win 1 crore. First move?",[["Buy a home","house"],["Travel","plane"],["Invest it","chart"],["Quit a job","palm"]]],
["d4","deep","us","pick","What would you most want more of, for us?",[["Time","clock"],["Adventure","backpack"],["Calm","candle"],["Help at home","broom"]]],
["d5","deep","whatif","scale","How ready do you feel for big life changes?",[["Not yet"],["Getting there"],["Mostly ready"],["Bring it on"]]],
["d6","deep","us","pick","Where do you see us in 5 years?",[["Same city, bigger home","bighouse"],["A new city","skyline"],["Abroad","globe"],["Anywhere, together","twohearts"]]]
];
/* one answer in words */
window.HumQuestion=function(id,a){var q=HumQuestions.filter(function(x){return x[0]===id})[0];return q&&q[5][a]?q[4]+" "+q[5][a][0]:""};
