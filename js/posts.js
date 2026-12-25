// The 72 pretend posts. Six topics, each written in all four moods, three times over.
// That balance is what lets the model tell "you stop for money" from "you stop for worry".
// Every person here is invented. Each line is: name, post, reply.
const POSTS = (() => {
  const written = {
    money: {
      worry: [
        ['Nia', "Rent went up again. I've started counting the coins in jars.", 'Same. I sold the second chair.'],
        ['Otto', 'The bill says final notice. I never got a first one.', 'Mine went to the neighbors. Check with them.'],
        ['Bea', 'My card got declined at the front of a long line.', 'My stomach dropped just reading this.'],
      ],
      outrage: [
        ['Ravi', 'My bank charged me a fee for not having enough money.', 'A fine for being broke. Perfect.'],
        ['June', 'The ticket was forty dollars. The fees were thirty-one.', 'Convenience fee. Convenient for who?'],
        ['Omar', 'They cut our hours, then the boss showed us his boat.', "He named it after the team, didn't he."],
      ],
      wonder: [
        ['Tess', "Found a coin from 1743 sewn inside my grandpa's old coat.", 'Somebody carried that on a horse.'],
        ['Kofi', 'A receipt from 1951. The whole house cost nine thousand dollars.', 'With the garden? Even with the garden?'],
        ['Lena', 'This shop lets you pay with a song. Nobody needs money.', 'What did you sing?'],
      ],
      comfort: [
        ['Milo', 'Paid off the last of it yesterday. Slept like a stone.', 'Proud of you, stranger.'],
        ['Ines', "My receipt just said 'already paid.' No name, nothing else.", "There's always one good person in line."],
        ['Theo', 'Dad slipped a twenty in my coat again. He always does.', 'Never tell him you noticed.'],
      ],
    },
    health: {
      worry: [
        ['Yuki', "It's 3 a.m. and my heart is doing the thing again.", 'Mine too. Nights are louder.'],
        ['Dara', 'The clinic said call back today. They close in four minutes.', 'Pick up, pick up, pick up.'],
        ['Felix', 'Grandma asked me the same question five times this morning.', "That's how it started with ours."],
      ],
      outrage: [
        ['Amina', "The clinic called my pain 'probably nothing.' It was not nothing.", 'Go back. Make them write it down.'],
        ['Hugo', "We waited nine hours in the ER. They'd lost our form.", 'And nobody said sorry, did they.'],
        ['Priya', 'Same pills, same factory. Triple the price across the border.', "You're paying for the box."],
      ],
      wonder: [
        ['Sol', 'We dream two hours every night and forget almost all.', 'So where does it all go?'],
        ['Greta', "Heard a heartbeat on the scan today. It sounds like galloping horses.", 'They are coming straight for you.'],
        ['Idris', 'First day with hearing aids. Rain has a sound on leaves.', 'Wait until you hear snow.'],
      ],
      comfort: [
        ['Maeve', 'First full night of sleep in months. I feel brand new.', 'Saving this for later.'],
        ['Luca', 'Scan came back clear. We ate fries in the parking lot.', 'Best fries of your life.'],
        ['Zola', "Fever's finally gone. Someone put a blanket on me while I slept.", 'That someone is a keeper.'],
      ],
    },
    friends: {
      worry: [
        ['Arlo', "She typed for ten minutes, then just sent 'never mind.'", "It's never 'never mind.'"],
        ['Suki', "My best friend has a new best friend. She's really nice.", "That's the worst part, isn't it."],
        ['Dev', 'Everyone left the group chat last night. Nobody has said why.', 'Ask one person. Just one.'],
      ],
      outrage: [
        ['Elif', 'He read it, liked it, and says he never saw it.', 'Screenshots exist, Daniel.'],
        ['Jonah', 'She told everyone my news before I could tell anyone.', 'That was yours to tell.'],
        ['Paz', 'They went without me, then asked me to like the photos.', 'Do not like the photos.'],
      ],
      wonder: [
        ['Wren', 'Turns out my roommate and I were born the same minute.', 'Different countries? Tell me different countries.'],
        ['Tariq', "There's a photo of me and my best friend, before we met.", 'Same beach, same day?'],
        ['Cleo', "Two strangers on my train just found out they're cousins.", 'Please say the whole car clapped.'],
      ],
      comfort: [
        ['Anders', "We don't text for months, then talk like it's been minutes.", "That's the real kind."],
        ['Mina', 'He saved me a seat. He always saves me a seat.', 'Keep him.'],
        ['Rosa', 'Same four friends, same terrible jokes. Twelve years of Thursdays now.', 'Never fix the jokes.'],
      ],
    },
    tech: {
      worry: [
        ['Kai', 'My phone showed an ad for something I only thought about.', 'Turn it off. Does it turn off?'],
        ['Edie', 'The speaker laughed last night. Nobody had asked it anything.', 'Unplug it. Put it outside.'],
        ['Samir', "It says the update can't be undone. It's at 99 percent.", 'Do not touch anything.'],
      ],
      outrage: [
        ['Freya', "The app won't let me cancel in the app. I must call.", 'Signing up took four seconds.'],
        ['Nico', "My doorbell needs a monthly subscription now. It's a doorbell.", 'Knocking is still free.'],
        ['Asha', 'The app I paid for now has ads about paying more.', 'Every single one of them.'],
      ],
      wonder: [
        ['Bram', 'My charger is faster than the computer that reached the moon.', 'And I use mine for a toothbrush.'],
        ['Lupe', 'A robot folded my shirt, paused, then fixed the collar.', 'It cared. Did it care?'],
        ['Viktor', 'The kid next door built a radio from scrap. It found Brazil.', 'Of course it found Brazil.'],
      ],
      comfort: [
        ['Noor', 'Turned my phone off for a day. Nothing happened. It was lovely.', 'Reading this on my phone, feeling seen.'],
        ['Gus', 'The robot vacuum follows our old dog around like a friend.', "They're best friends. That's settled."],
        ['Thea', 'My old laptop still opens to a photo of our first place.', 'Never update that one.'],
      ],
    },
    nature: {
      worry: [
        ['Emeka', 'The sea took another three feet of our yard this winter.', 'How much yard is left?'],
        ['Pia', "The birds went quiet an hour ago. They haven't started again.", 'Go inside.'],
        ['Rafi', "The river is at the third step. It's never passed two.", 'Move the car now.'],
      ],
      outrage: [
        ['Olive', 'They fenced off the beach so only hotel guests can swim.', "You can't buy a tide."],
        ['Dmitri', 'The oak was three hundred years old. It blocked their view.', 'A view of what? Stumps?'],
        ['Hana', 'Somebody dumped a couch in the river. An entire couch.', 'The dump is free on Sundays!'],
      ],
      wonder: [
        ['Caleb', 'The waves glowed blue tonight. Our footprints lit up behind us.', 'This is real? This is real.'],
        ['Ewan', 'This whole forest is one tree, joined together underground.', "So it's been holding its own hand."],
        ['Leila', 'A whale looked at me today. Not near me. At me.', "You've been seen. Properly."],
      ],
      comfort: [
        ['Marta', 'First warm day. The whole street is outside doing nothing.', 'Best event of the year.'],
        ['Joss', 'An old man waters the tree his wife planted. Every evening.', 'I hope it outgrows the house.'],
        ['Ada', 'Fell asleep to rain on the tent. Woke up to birds.', 'The two best sounds there are.'],
      ],
    },
    food: {
      worry: [
        ['Tomas', 'The fridge has been warm since Tuesday. We ate the chicken.', 'Please update us tomorrow.'],
        ['Bibi', "I left the pan on the stove. I'm on a train.", 'Call a neighbor. Call now.'],
        ['Cyrus', 'Thirty guests in an hour and the cake is still liquid.', 'Call it soup.'],
      ],
      outrage: [
        ['Fern', 'Eighteen dollars for soup. The bread was extra. So was butter.', 'Did they charge for the spoon?'],
        ['Gil', 'Somebody at work ate my lunch and left me the lid.', 'The lid is a message.'],
        ['Halima', 'They throw out forty loaves a night and lock the dumpster.', 'Imagine locking it.'],
      ],
      wonder: [
        ['Ivo', "This soup pot hasn't been emptied since my grandpa was born.", "So you're eating 1931."],
        ['Jae', 'Cracked one egg this morning. Three yolks. The kitchen went silent.', 'Buy a ticket. Any ticket.'],
        ['Kit', 'They found honey in a tomb, and you could still eat it.', 'Who volunteered to check?'],
      ],
      comfort: [
        ['Lior', "Mom's handwriting on the recipe just says 'more garlic, always.'", 'She was right, always.'],
        ['Moss', 'Sunday eggs, radio on, and nobody has to be anywhere.', 'Coming over. Save me two.'],
        ['Cass', 'The baker gave my son the corner piece. He ran home.', "He'll remember that at forty."],
      ],
    },
  };
  const curly = text => text.replace(/(^|\s)'/g, '$1\u2018').replace(/'/g, '\u2019');
  return Object.entries(written).flatMap(([topic, moods]) =>
    Object.entries(moods).flatMap(([mood, posts]) =>
      posts.map(([name, text, reply], scene) => ({
        topic, mood, scene, name, text: curly(text), reply: curly(reply), words: text.split(/\s+/).length,
      }))));
})();
