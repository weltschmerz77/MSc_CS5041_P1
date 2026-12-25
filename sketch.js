let gridSize = 8;
let radius = 500; // Earth radius
let earthPixels = [];
let rotationAngle = 0; // Rotation of earth
let avatarGif, avatarMidGif, avatarFinalGif, treeGif, treeChopGif, axePng, myFont, cutsceneGif; //sprites
let trees = [];
let axes = []; // Store thrown axes
let playerScore = 0;
let showWarning = false; 
let countdown = 5;
let speed = 7;
let gamePaused = true;
let beltRadius = radius + 45;
let lastAxeThrow = 0;
let treesize = 100;
let axe_size = 90;
let fireActive = false;
let fireExtinguishCount = 0;
let maxFireExtinguish = 7;
let fireBarWidth = 0;
let fireBackground = false;
let bgmStage0, bgmStage1, bgmStage2, bgmGameOver; // Background music
let fireFrame = 0;
let treeSpawnInterval;
let infectionActive = false; // Tracks if infection is present
let infectionProgress = 0; // Tracks shake progress
let maxInfectionProgress = 7; // Number of shakes needed to remove infection
let gameover2 = false;
let gameOverGif2;
let bgmGameOver2;

let port;
let connectBtn;
let serialConnected = false;

// Avatar evolution
let avatarStage = 0;
let cutsceneActive = false; // Track if cutscene is playing
let cutsceneText = ""; // Store evolution message
let cutsceneTime = 3000; // Cutscene duration (2.5 seconds)

//Messages
let showChopReminder = true;
let firstTreeAppeared = false;
let firstTreeChopped = false;
let gameOverCutsceneActive = false;

//load assets
function preload() {
  avatarGif = loadImage('assets/monkey.gif');
  avatarMidGif = loadImage('assets/monkey_2.gif');
  avatarFinalGif = loadImage('assets/human.gif');
  treeGif = loadImage('assets/tree.gif'); 
  treeChopGif = loadImage('assets/tree_chop.gif'); 
  axePng = loadImage('assets/axe.png'); 
  cutsceneGif = loadImage('assets/evolution.gif');
  myFont = loadFont('assets/font.ttf');
  gameOverGif = loadImage('assets/game_over.gif');
  gameOverGif2 = loadImage('assets/gameOverGif2.gif');
  bgmStage0 = loadSound('assets/bgm_stage0.mp3');
  bgmStage1 = loadSound('assets/bgm_stage1.mp3');
  bgmStage2 = loadSound('assets/bgm_stage2.mp3');
  bgmGameOver = loadSound('assets/bgm_gameover.mp3');
}

//set up canvas
function setup() {
  createCanvas(800, 600, WEBGL);
  connectBtn = createButton("Connect");
  
  connectBtn.mousePressed(connectBtnClick);
  changeBGM(bgmStage0);
  generateEarth();
  if (connectBtn) { // Ensure button is defined
    connectBtn.position(windowWidth / 2 - 50, windowHeight - 150);
  }
  
  port = createSerial();
  let usedPorts = usedSerialPorts();
  if (usedPorts.length > 0) {
    port.open(usedPorts[0], 115200);
    serialConnected = true;
  }
}

function windowResized() {
  if (serialConnected) { // Ensure serial is connected
    connectBtn.position(windowWidth / 2 - 50, windowHeight - 150);
  } else {
    console.log("Need to wait for serial connection to be established!");
  }
}


//open the portal when the button is clicked
function connectBtnClick() {
  if (!port.opened()) {
    port.open("MicroPython", 115200);
  } else {
    port.close();
  }
  updateButtonLabel();
}

//update the button label based on current port connection state
function updateButtonLabel() {
  if (port.opened()) {
    connectBtn.innerHTML = "Disconnect";
  } else {
    connectBtn.innerHTML = "Connect to Micro:bit";
  }
}

//trigger cutscene for game over
function triggerGameOverCutscene() {
  gameOverCutsceneActive = true;
  gamePaused = true;  // Stop the game logic
  changeBGM(bgmGameOver);

  setTimeout(() => {
    gamePaused = false; // Allow game to resume
    gameOverCutsceneActive = false; //Reset cutscene state after it ends
  }, 10000);
}


// Game Over Cutscene
function drawGameOverCutscene() {
  if (gameOverCutsceneActive) {
    background(0);
    imageMode(CENTER);
    image(gameOverGif, 0, 0, width, height);

    fill(255);
    textFont(myFont);
    textSize(80);
    textAlign(CENTER);
    text("GAME OVER!", 0, -height / 4);
    textSize(50);
    text("YOU SAVED EARTH FROM HUMANITY!", 0, height / 6);
  }
}

// Game Over Cutscene 2 (when player score reach 100)
function drawGameOverCutscene2() {
  if (gameOverCutsceneActive) {
    background(0);
    imageMode(CENTER);
    image(gameOverGif2, 0, 0, width, height);

    fill(255,255,0);
    stroke(0);
    strokeWeight(4);
    textFont(myFont);
    textSize(80);
    textAlign(CENTER);
    text("GAME OVER!", 0, -height / 4);
    textSize(20);
    text("'MOTHER, HELP ME,THERE'S A HEAD ATTACHED TO MY NECK AND I'M IN IT", 0, height / 6);
  }
}

// Function to trigger a cutscene for evolution
function triggerCutscene(message) {
  cutsceneActive = true;
  cutsceneText = message;
  gamePaused = true; // Pause game during cutscene
  
  // Resume game after cutscene ends
  setTimeout(() => {
    cutsceneActive = false;
    gamePaused = false;
  }, cutsceneTime);
}


// Draw cutscene overlay
function drawCutscene() {
  background(0);
  imageMode(CENTER);
  image(cutsceneGif, 0, 0, width, height); // Display evolution cutscene GIF
  
  // Show text
  fill(255);
  textFont(myFont);
  textSize(100);
  textAlign(CENTER);
  text(cutsceneText, 0, -height / 3);
}

function evolveAvatar() {
  if (playerScore >= 40 && avatarStage === 0) {
    avatarStage = 1;
    triggerCutscene("EVOLUTION SUCCESS!");
    generateEarth();
    changeBGM(bgmStage1);
    port.write("fire_on\n");
    
    // Start Fire Background After 2.5 Seconds
    setTimeout(() => {
      fireBackground = true;
      fireActive = true;
    }, 2500);
    
  } else if (playerScore >= 80 && avatarStage === 1) {
    avatarStage = 2;
    triggerCutscene("EVOLUTION SUCCESS!");
    generateEarth();
    changeBGM(bgmStage2);
    port.write("infection_on\n");
    // Trigger Infection background after 3 seconds
    setTimeout(() => {
      infectionActive = true; 
      infectionProgress = 0; // Reset progress
      gamePaused = true;
    }, 3000);
  }
  //trigger game over2 when score reach 100
  else if (playerScore >= 100){
    triggerGameOverCutscene();
    gameover2 = true
  }
}

//draw the pixel earth
function generateEarth() {
  earthPixels = [];
  for (let x = -radius; x < radius; x += gridSize) {
    for (let y = -radius; y < radius; y += gridSize) {
      if (dist(x, y, 0, 0) < radius) {
        let col;
        let noiseValue = noise((x + 200) * 0.02, (y + 200) * 0.02);

        // Change earth color based on evolution stage
        if (avatarStage === 0) {
  col = noiseValue > 0.75 ? color(200, 230, 255) :  // Ice caps
        noiseValue > 0.50 ? color(34, 139, 34)  :  // Green forests
        noiseValue > 0.30 ? color(0, 80, 180)  :  // Shallow ocean
                           color(0, 50, 120);  // Deep ocean
}

 if (avatarStage === 1) {
  col = noiseValue > 0.65 ? color(255, 69, 0) :  // Bright Red-Orange Fire
        noiseValue > 0.45 ? color(255, 140, 0) : // Molten Lava Cracks
        noiseValue > 0.25 ? color(50, 50, 50)  : // Charcoal Gray
                            color(100, 100, 100); // Smoke & Ash
} else if (avatarStage === 2) {
  col = noiseValue > 0.65 ? color(80, 0, 80) :  // Toxic Purple
        noiseValue > 0.45 ? color(100, 100, 100) : // Dark Gray
        noiseValue > 0.25 ? color(0, 100, 0)  : // Dark Sickly Green
                            color(50, 50, 50); 
}
        earthPixels.push({ x, y, col });
      }
    }
  }
}


function spawnTree() {
  // console.log("Tree spawned!")
  if (fireActive) return;
  let startX = -100 + 200; // Player is at -100, so trees spawn at -100 + 100 = 0
  let startY = -80; // Same Y as player to align properly

  trees.push({ x: startX, y: startY, chopping: false, chopTimer: 0 });
}

// Show tutorial message when the first tree spawns
if (!firstTreeAppeared) {
  firstTreeAppeared = true;
  showChopReminder = true;
}

function draw() {
  background(10);
  let str = port.readUntil("\n");
  handleInput(str.trim());
  // console.log(str.trim())
  
  if (gameOverCutsceneActive) {
  if (gameover2) {
    drawGameOverCutscene2(); // Call the second game over cutscene
  } else {
    drawGameOverCutscene(); // Call the first game over cutscene
  }
  return;
}
  // If cutscene is active, show it and pause everything
  if (cutsceneActive) {
    drawCutscene();
    return;
  }
  
  //if the game is started, hide the connection button
  if (!gamePaused) {
    connectBtn.hide();
  }
  
  updateButtonLabel()
  
  //Change Background Based on earth Status
  if (infectionActive) {
    background(80, 0, 80); // Toxic purple infection color
  } else if (fireBackground) {
    background(255, 69, 0); // Fire effect
  } else {
    background(10); // Normal Background
  }
  if (fireActive){
    drawFireExtinguishUI();
  } else if (infectionActive){
    drawInfectionProgress();
  }
  fireFrame += 0.02;
  
  // Rotate Earth only if game is not paused
  if (!gamePaused) {
    rotationAngle += -0.02;
  }

  push();
  translate(0, 450);
  rotateZ(rotationAngle);

  // Draw the pixelated Earth
  for (let p of earthPixels) {
    fill(p.col);
    noStroke();
    push();
    translate(p.x, p.y);
    rect(0, 0, gridSize, gridSize);
    pop();
  }
  pop(); // End Earth rotation
  //call functions from below to draw each item
  drawTrees();
  drawAxes();
  drawAvatar();
  drawScore();
  evolveAvatar();
  if (showWarning) {
    drawWarning();
  }
  if (showChopReminder) {
    drawChopReminder();
  }
}

function drawChopReminder() {
  push();
  resetMatrix();
  fill(255, 255, 0);
  textFont(myFont);
  textSize(30);
  textAlign(CENTER);
  text("Press button B to chop tree!", 0, -height / 3);
  pop();
}

function drawAvatar() {
  push();
  resetMatrix();
  translate(-150,-65); 
  imageMode(CENTER);
  
// Switch avatar based on evolution
  if (avatarStage === 0) {
    image(avatarGif, 0, 0, 80, 80);
  } else if (avatarStage === 1) {
    image(avatarMidGif, 0, 0, 300, 300);
  } else {
    image(avatarFinalGif, 0, 0, 100, 100);
  }

  pop();
}

function drawTrees() {
  if (fireActive) return;//stops drawing trees when fire state is active
  for (let i = trees.length - 1; i >= 0; i--) {
    let tree = trees[i];

    // Move tree like a conveyor belt
    if (!gamePaused) {
      tree.x -= speed; 
    }

    push();
    resetMatrix();
    translate(tree.x, tree.y);
    imageMode(CENTER);

    if (tree.chopping) {
      image(treeChopGif, 0, 0, treesize, treesize);
      tree.chopTimer--;
      if (tree.chopTimer <= 0) {
        trees.splice(i, 1); // Remove chopped tree
        playerScore += 5; // Add score
        gamePaused = false; // Resume movement
        countdown = 3; // Reset countdown
        showChopReminder = false;
      }
    } else {
      image(treeGif, 0, 0, treesize, treesize);
    }
    pop();

    // Stop game if tree reaches avatar and isn't chopped
    if (!tree.chopping && tree.x < -100 && tree.x > -120) {
      showWarning = true;
      gamePaused = true; // Stop movement
      return;
    }
  }

  showWarning = false; // Hide warning when tree is chopped
}
//use this function to transition between microbit and keyboard testing
function handleInput(action) {
  let currentTime = millis(); // Get current time

  //start the game
  if (action === "START") {
    startGame();
    return;
  }
  
  if (action === "RESTART"){
    restartGame();
    return;
  }
  
  // If Fire is Active, Handle Extinguishing
  if (fireActive && action === "b") {
    fireExtinguishCount++;
    console.log(fireExtinguishCount);
    fireBarWidth = map(fireExtinguishCount, 0, maxFireExtinguish, 0, 200);

    if (fireExtinguishCount >= maxFireExtinguish) {
      fireActive = false;  // Fire is put out
      fireBackground = false;  // Restore Normal Background
      fireExtinguishCount = 0; // Reset Counter
      port.write("fire_off\n");
      fireBarWidth = 0;
      if (!gamePaused) {
        console.log("Fire cleared! Resuming tree spawn...");
        scheduleTreeSpawn();
      }
    }
    return; // Stop further input processing
  }
  
  if (action === "SHAKE" && infectionActive) {
    infectionProgress++;
    console.log("Shake detected! Progress:", infectionProgress);

    if (infectionProgress >= maxInfectionProgress) {
      infectionActive = false; // Remove infection
      gamePaused = false; //resume the game
      infectionProgress = 0; // Reset progress
      port.write("infection_off\n");
      console.log("Infection cleared!");

      // Resume tree spawning after infection is removed
      if (!gamePaused && !fireActive) {
        scheduleTreeSpawn();
      }
    }
    return; // Prevent other actions
  }

  // Handle Axe Throwing
  if (action === "THROW_AXE" && currentTime - lastAxeThrow > 1000) { // 1-second cooldown
    let axe = {
      x: -100, // Start at player's position
      y: -65,  // Same Y as player
      speedX: 15 
    };
    axes.push(axe);
    lastAxeThrow = currentTime; // Update last throw time
  }
}

// //keyboard testing, need to switch to microbit later
// function keyPressed() {
//   if (key === " ") { 
//     handleInput("THROW_AXE"); // Spacebar to throw axe
//   } else if (key === "b") { 
//     handleInput("BLOW"); // 'B' key to simulate blowing
//   } else if (key === "Enter") { 
//     handleInput("START"); // Press Enter to Start Game
//   } else if (key === "s") { // Simulate shaking for testing
//     handleInput("SHAKE");
//   }
// }


function drawAxes() {
  for (let i = axes.length - 1; i >= 0; i--) {
    let axe = axes[i];

    // Move axe towards the tree at the speed of speedX
    axe.x += axe.speedX;

    push();
    resetMatrix();
    translate(axe.x, -65); // Fixed Y position
    imageMode(CENTER);
    image(axePng, 0, 0, axe_size, axe_size); // Axe size
    pop();

    // Check if the axe hit any tree
    for (let j = trees.length - 1; j >= 0; j--) {
      let tree = trees[j];
      if (dist(axe.x, -65, tree.x, tree.y) < 30 && !tree.chopping) {
        tree.chopping = true;
        tree.chopTimer = 10; // GIF plays for 30 frames
        axes.splice(i, 1); // Remove axe after impact
        break;
      }
    }

    // Remove axe if it goes off-screen
    if (axe.x > width / 2) {
      axes.splice(i, 1);
    }
  }
}

function drawScore() {
  push();
  resetMatrix();
  textFont(myFont); //set the uploaded font
  fill(255);
  textSize(100);
  textAlign(LEFT);
  text("Score: " + playerScore, -width * 0.5, -height * 0.4);
  pop();
}

function drawWarning() {
  if (fireActive) return;//hide the countdown when fire is active
  if (countdown > 0) {  // Show only if time remains
    push();
    resetMatrix();
    fill(255, 0, 0);
    textFont(myFont);
    textSize(35);
    textAlign(CENTER);
    text("CHOP THE TREE TO KEEP MOVING!", 0, -height / 4);
    textSize(22);
    text("COUNTDOWN: " + countdown, 0, -height / 4 + 25);
    pop();
  }

  // Update countdown every second
  if (frameCount % 30 === 0 && countdown > 0) {
    countdown--;
  }

  // Trigger Game Over when countdown reaches 0
  if (countdown === 0) {
    triggerGameOverCutscene();
  }
}

//attempt to draw the fire extinguish progress bar
function drawFireExtinguishUI() {
  push();
  resetMatrix();
  fill(255);
  textFont(myFont);
  textSize(45);
  textAlign(CENTER);
  text("BLOW TO PUT OUT FIRE!", 0, -height / 4);

  // Draw Fire Extinguish Bar
  fill(50);
  rectMode(CENTER);
  rect(-400, 300, 200, 20, 5); // Background Bar
  fill(0, 200, 255); // Blue
  rect(-100 + fireBarWidth / 2, height / 6, fireBarWidth, 20, 5); // Fill Bar
  pop();
}

function drawInfectionProgress() {
  push();
  resetMatrix();
  fill(255);
  textFont(myFont);
  textSize(45);
  textAlign(CENTER);
  text("SHAKE OFF INFECTION!", 0, -height / 4);

  //Infection Progress Bar
  fill(50);
  rectMode(CENTER);
  rect(0, 200, 200, 20, 5); // Background Bar
  fill(0, 255, 0); // Green healing effect
  rect(-100 + infectionProgress * 20, 200, infectionProgress * 20, 20, 5);
  pop();
}


// startGame function
function startGame() {
    console.log("Start button clicked!");
    
    // Remove start screen if it exists
    let startScreen = document.getElementById("start-screen");
    if (startScreen) {
        startScreen.remove();
    }
    if (connectBtn) {
    connectBtn.hide();
    }
    

    // Show the game container
    document.getElementById("game-container").style.display = "block";

    // Start the game logic
    if (gamePaused) {
        gamePaused = false;  // Unpause the game
        console.log("Game started, scheduling tree spawn...");
        scheduleTreeSpawn(); // Start tree spawning loop
    }
}
function scheduleTreeSpawn() {
  if (treeSpawnInterval) clearInterval(treeSpawnInterval);
  // console.log("scheduleTreeSpawn() called..."); // Debugging log

  treeSpawnInterval = setInterval(() => {
    if (!gamePaused && !fireActive) {
      spawnTree();
    }
  }, 3000); // Fixed interval of 3 seconds
}

function changeBGM(newBGM) {
  [bgmStage0, bgmStage1, bgmStage2, bgmGameOver].forEach(bgm => {
    if (bgm && bgm.isPlaying()) bgm.stop();
  }); // Stop any currently playing BGM

  if (!newBGM.isPlaying()) {
    newBGM.loop(); // Play and loop the new music
  }
}

//function to restart the game
function restartGame() {
  console.log("Game Restarting...");
  loop();
  // Reset game state variables
  playerScore = 0;
  avatarStage = 0;  // Reset evolution stage
  gamePaused = false;  // Ensure the game starts again
  gameOverCutsceneActive = false;
  gameover2 = false; // Reset second game over state
  fireActive = false;
  fireBackground = false;
  infectionActive = false;
  fireExtinguishCount = 0;
  infectionProgress = 0;
  showWarning = false;
  firstTreeAppeared = false;
  firstTreeChopped = false;
  showChopReminder = true;
  fireBarWidth = 0;
  countdown = 5; // Reset countdown timer
  trees = [];
  axes = [];
  changeBGM(bgmStage0);
  generateEarth();
  // Ensure tree spawning resumes properly
  clearInterval(treeSpawnInterval); // Clear any previous intervals
  setTimeout(() => {
    scheduleTreeSpawn();
  }, 100); // Delay to ensure reset
  console.log("Game Restarted!");
}

