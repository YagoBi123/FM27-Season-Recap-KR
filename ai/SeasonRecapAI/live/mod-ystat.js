/* Yagobi — 🧮 평점 해설 (for everyone since v2; Yagobi Stat preset when picked). Splits each of our players' match rating into the parts of the game's own
   rating formula: start 6.70, each recorded action × its weight, the minutes adjuster, and what is left over
   (the game's inner bonuses that are not in the match archive: decisive / good goals, beating expectations…).
   The formula is the one in FM27's simatch.fmf: FM's stock one, or a Yagobi Stat preset when the Yagobi Stat
   installer left mod-ystatcfg.js beside this file. Only visible match numbers from our archive are used. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var D = {"names":["90min Adjuster","Goals","Good Goal Adder","Great Goal Adder","Decisive Goal","Decisive Late Goal","Cumulative Goal Bonus","Goals minus xG times 100 (only if negative)","Assists","Cumulative Assist Bonus","Shots","Shots On Target","Penalties Scored","Penalties Missed","Key Passes","Passes Completed","Passes Incomplete","Dribbles","Times Was Fouled","Crosses Completed","Crosses Incompleted","Chances Created","Open Play xA","Tackles Won","Tackles Lost","Interceptions","Fouls Committed","Blocks","Clearances","Mistakes Leading to Goals","Possession Won","Aerial Duels Won","Aerial Duels Lost","Clean Sheet","Own Goal","Saves","Good Saves Adder","Great Saves Adder","Penalties Saved Adder","Penalties Conceded","Keeper less than 5 shot boost","Yellow Card","Second Yellow Card","Red Card","Shootout Scored","Shootout Missed","Shootout Saved","Shootout Winning Pen","Shootout Saved Pen to Win","Shootout Missed Losing Pen","Team Goals For","Team Goals Conceded"],"best":{"GK":0,"CB":1,"SW":1,"RB":12,"LB":12,"CDM":24,"CM":24,"CAM":8,"RM":7,"LM":7,"RW":7,"LW":10,"ST":21,"RWB":12,"LWB":12},"tabs":{"salty":{"0":[-371,960,80,200,200,280,120,3,480,80,0,0,280,-320,40,2,-5,0,0,0,0,96,4,0,0,0,-16,0,8,-800,4,0,0,320,-480,80,120,280,640,-400,0,-120,-200,-800,120,-200,240,80,160,-120,40,-120],"1":[-547,880,80,200,200,280,120,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,56,-16,48,-20,64,16,-640,12,24,-16,240,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-96],"7":[-767,760,80,200,200,280,120,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,40,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-20],"8":[-837,760,80,200,200,280,120,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,40,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-20],"10":[-617,720,80,200,200,280,120,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,0],"12":[-543,880,80,200,200,280,120,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,56,-16,48,-20,64,16,-640,12,24,-16,240,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-96],"21":[-431,720,80,200,200,280,120,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,0],"24":[-472,800,80,200,200,280,120,3,440,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,64,-16,56,-20,72,16,-640,0,16,-16,80,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,40,-40]},"base":{"0":[-399,1140,95,238,238,332,142,4,570,95,0,0,332,-380,48,2,-6,0,0,0,0,114,5,0,0,0,-19,0,10,-950,5,0,0,380,-570,95,142,332,760,-475,0,-142,-238,-950,142,-238,285,95,190,-142,48,-142],"1":[-605,1045,95,238,238,332,142,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,66,-19,57,-24,76,19,-760,14,28,-19,285,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-114],"7":[-859,902,95,238,238,332,142,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,48,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-24],"8":[-945,902,95,238,238,332,142,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,48,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-24],"10":[-677,855,95,238,238,332,142,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,0],"12":[-595,1045,95,238,238,332,142,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,66,-19,57,-24,76,19,-760,14,28,-19,285,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-114],"21":[-463,855,95,238,238,332,142,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,0],"24":[-511,950,95,238,238,332,142,4,522,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,76,-19,66,-24,86,19,-760,0,19,-19,95,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,48,-48]},"generous":{"0":[-400,1380,115,288,288,402,172,5,690,115,0,0,402,-460,57,2,-7,0,0,0,0,138,6,0,0,0,-23,0,12,-1150,6,0,0,460,-690,115,172,402,920,-575,0,-172,-288,-1150,172,-288,345,115,230,-172,57,-172],"1":[-642,1265,115,288,288,402,172,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,80,-23,69,-29,92,23,-920,17,34,-23,345,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-138],"7":[-935,1092,115,288,288,402,172,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,57,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-29],"8":[-1045,1092,115,288,288,402,172,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,57,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-29],"10":[-708,1035,115,288,288,402,172,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,0],"12":[-622,1265,115,288,288,402,172,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,80,-23,69,-29,92,23,-920,17,34,-23,345,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-138],"21":[-462,1035,115,288,288,402,172,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,0],"24":[-522,1150,115,288,288,402,172,5,632,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,92,-23,80,-29,103,23,-920,0,23,-23,115,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,57,-57]},"stock":{"0":[-720,600,100,200,350,400,300,4,300,200,30,20,350,-200,30,7,0,20,30,40,-8,0,7,40,-20,50,-40,50,0,-300,0,20,-20,500,-300,100,200,400,450,0,125,-50,-100,-300,200,-200,300,100,300,-100,50,-100],"1":[-590,500,100,200,350,400,300,4,300,200,30,20,350,-200,30,5,-15,20,30,40,-8,0,7,56,-28,70,-40,100,30,-200,10,20,-20,300,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-75],"7":[-770,500,100,200,350,400,300,4,350,200,30,20,350,-200,40,7,-21,40,30,60,-12,0,10,40,-20,25,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-50],"8":[-700,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-21,40,30,40,-8,0,10,40,-20,50,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"10":[-690,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-14,20,30,40,-8,0,10,40,-20,25,-20,50,10,-200,10,20,-20,25,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"12":[-650,500,100,200,350,400,300,4,300,200,30,20,350,-200,30,5,-15,28,30,40,-8,0,7,56,-28,70,-40,100,30,-200,10,20,-20,300,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,50,-75],"21":[-620,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-14,20,30,40,-8,0,10,40,-20,25,-20,50,10,-200,10,20,-20,25,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50],"24":[-650,550,100,200,350,400,300,4,350,200,42,28,350,-200,40,7,-21,40,30,40,-8,0,10,40,-20,50,-40,50,10,-200,10,20,-20,75,-300,0,0,0,0,0,0,-50,-100,-300,200,-200,0,100,0,-100,75,-50]},"salty13":{"0":[-283,960,64,160,144,200,80,3,480,80,0,0,280,-320,40,2,-5,0,0,0,0,96,4,0,0,0,-16,0,8,-800,4,0,0,224,-480,80,120,280,640,-400,0,-120,-200,-800,120,-200,240,80,160,-120,28,-84],"1":[-799,880,64,160,144,200,80,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,80,-16,80,-20,96,28,-640,12,40,-16,200,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-67],"7":[-789,760,64,160,144,200,80,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,28,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-14],"8":[-697,760,64,160,144,200,80,3,440,80,0,28,280,-320,64,3,-11,44,24,32,-8,96,4,52,-16,48,-20,60,12,-600,6,20,-12,28,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-14],"10":[-688,720,64,160,144,200,80,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,0],"12":[-758,880,64,160,144,200,80,3,480,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,80,-16,80,-20,96,28,-640,12,40,-16,200,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-67],"21":[-603,720,64,160,144,200,80,3,440,80,0,32,280,-320,64,2,-10,40,24,32,-8,96,4,40,-16,40,-20,48,8,-560,12,24,-8,0,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,0],"24":[-478,800,64,160,144,200,80,3,440,80,0,24,280,-320,64,3,-12,48,24,32,-8,96,4,64,-16,56,-20,72,16,-640,0,16,-16,56,-480,0,0,0,0,-400,0,-120,-200,-800,120,-200,0,80,0,-120,28,-28]},"base13":{"0":[-295,1140,76,190,171,238,95,4,570,95,0,0,332,-380,48,2,-6,0,0,0,0,114,5,0,0,0,-19,0,10,-950,5,0,0,266,-570,95,142,332,760,-475,0,-142,-238,-950,142,-238,285,95,190,-142,33,-100],"1":[-903,1045,76,190,171,238,95,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,95,-19,95,-24,114,33,-760,14,48,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-80],"7":[-889,902,76,190,171,238,95,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"8":[-782,902,76,190,171,238,95,4,522,95,0,33,332,-380,76,3,-13,52,28,38,-10,114,5,62,-19,57,-24,71,14,-712,7,24,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"10":[-763,855,76,190,171,238,95,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"12":[-850,1045,76,190,171,238,95,4,570,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,95,-19,95,-24,114,33,-760,14,48,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-80],"21":[-667,855,76,190,171,238,95,4,522,95,0,38,332,-380,76,3,-11,48,28,38,-10,114,5,48,-19,48,-24,57,10,-665,14,28,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"24":[-519,950,76,190,171,238,95,4,522,95,0,28,332,-380,76,4,-14,57,28,38,-10,114,5,76,-19,66,-24,86,19,-760,0,19,-19,66,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-33]},"generous13":{"0":[-273,1380,92,230,207,288,115,5,690,115,0,0,402,-460,57,2,-7,0,0,0,0,138,6,0,0,0,-23,0,12,-1150,6,0,0,322,-690,115,172,402,920,-575,0,-172,-288,-1150,172,-288,345,115,230,-172,40,-121],"1":[-1001,1265,92,230,207,288,115,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,115,-23,115,-29,138,40,-920,17,57,-23,288,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-97],"7":[-979,1092,92,230,207,288,115,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,40,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-20],"8":[-854,1092,92,230,207,288,115,5,632,115,0,40,402,-460,92,4,-16,63,34,46,-12,138,6,75,-23,69,-29,86,17,-862,9,29,-17,40,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-20],"10":[-818,1035,92,230,207,288,115,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,0],"12":[-930,1265,92,230,207,288,115,5,690,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,115,-23,115,-29,138,40,-920,17,57,-23,288,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-97],"21":[-709,1035,92,230,207,288,115,5,632,115,0,46,402,-460,92,3,-14,57,34,46,-12,138,6,57,-23,57,-29,69,12,-805,17,34,-12,0,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,0],"24":[-532,1150,92,230,207,288,115,5,632,115,0,34,402,-460,92,5,-17,69,34,46,-12,138,6,92,-23,80,-29,103,23,-920,0,23,-23,80,-690,0,0,0,0,-575,0,-172,-288,-1150,172,-288,0,115,0,-172,40,-40]},"salty14":{"0":[-945,820,66,164,148,205,41,2,574,41,0,0,287,-328,0,6,-5,0,0,0,0,98,4,0,0,0,-16,0,34,-820,29,0,0,738,-492,115,123,287,656,-410,0,-123,-205,-820,123,-205,246,82,164,-123,29,-86],"1":[-1480,943,66,164,148,205,41,2,574,41,0,25,287,-328,46,8,-12,29,25,33,-8,41,4,86,-16,92,-20,92,75,-656,29,69,-16,205,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,-49],"7":[-1410,943,66,164,148,205,41,2,574,41,0,29,287,-328,83,11,-11,43,25,33,-8,41,4,72,-16,66,-20,53,18,-615,34,44,-12,29,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,-14],"8":[-1095,943,66,164,148,205,41,2,574,41,0,29,287,-328,83,11,-11,43,25,33,-8,41,4,72,-16,66,-20,53,18,-615,34,44,-12,29,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,-14],"10":[-1410,943,66,164,148,205,41,2,574,41,0,33,287,-328,80,11,-10,29,25,33,-8,41,4,57,-16,46,-20,49,8,-574,34,43,-8,0,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,0],"12":[-1300,943,66,164,148,205,41,2,574,41,0,25,287,-328,46,8,-12,29,25,33,-8,41,4,86,-16,92,-20,92,75,-656,29,69,-16,205,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,-49],"21":[-982,943,66,164,148,205,41,2,574,41,0,33,287,-328,80,11,-10,29,25,33,-8,41,4,57,-16,46,-20,49,8,-574,34,43,-8,0,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,0],"24":[-1453,943,66,164,148,205,41,2,574,41,0,25,287,-328,86,11,-12,57,25,33,-8,41,4,86,-16,86,-20,57,29,-656,34,46,-16,57,-492,0,0,0,0,-410,0,-123,-205,-820,123,-205,0,82,0,-123,29,-29]},"base14":{"0":[-978,880,70,176,158,220,44,3,616,44,0,0,308,-352,0,6,-5,0,0,0,0,106,4,0,0,0,-18,0,37,-880,31,0,0,792,-528,123,132,308,704,-440,0,-132,-220,-880,132,-220,264,88,176,-132,31,-92],"1":[-1538,1012,70,176,158,220,44,3,616,44,0,26,308,-352,49,9,-13,31,26,35,-9,44,4,92,-18,99,-22,99,80,-704,31,74,-18,220,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,-53],"7":[-1443,1012,70,176,158,220,44,3,616,44,0,31,308,-352,89,12,-12,46,26,35,-9,44,4,77,-18,71,-22,57,20,-660,37,48,-13,31,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,-15],"8":[-1105,1012,70,176,158,220,44,3,616,44,0,31,308,-352,89,12,-12,46,26,35,-9,44,4,77,-18,71,-22,57,20,-660,37,48,-13,31,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,-15],"10":[-1436,1012,70,176,158,220,44,3,616,44,0,35,308,-352,86,12,-11,31,26,35,-9,44,4,62,-18,49,-22,53,9,-616,37,46,-9,0,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,0],"12":[-1345,1012,70,176,158,220,44,3,616,44,0,26,308,-352,49,9,-13,31,26,35,-9,44,4,92,-18,99,-22,99,80,-704,31,74,-18,220,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,-53],"21":[-977,1012,70,176,158,220,44,3,616,44,0,35,308,-352,86,12,-11,31,26,35,-9,44,4,62,-18,49,-22,53,9,-616,37,46,-9,0,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,0],"24":[-1493,1012,70,176,158,220,44,3,616,44,0,26,308,-352,92,12,-13,62,26,35,-9,44,4,92,-18,92,-22,62,31,-704,37,49,-18,62,-528,0,0,0,0,-440,0,-132,-220,-880,132,-220,0,88,0,-132,31,-31]},"generous14":{"0":[-1026,950,76,190,171,238,48,3,665,48,0,0,332,-380,0,7,-6,0,0,0,0,114,5,0,0,0,-19,0,40,-950,33,0,0,855,-570,133,142,332,760,-475,0,-142,-238,-950,142,-238,285,95,190,-142,33,-100],"1":[-1614,1092,76,190,171,238,48,3,665,48,0,28,332,-380,53,9,-14,33,28,38,-10,48,5,100,-19,106,-24,106,86,-760,33,80,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-57],"7":[-1489,1092,76,190,171,238,48,3,665,48,0,33,332,-380,96,13,-13,50,28,38,-10,48,5,83,-19,76,-24,62,21,-712,40,52,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"8":[-1124,1092,76,190,171,238,48,3,665,48,0,33,332,-380,96,13,-13,50,28,38,-10,48,5,83,-19,76,-24,62,21,-712,40,52,-14,33,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-17],"10":[-1475,1092,76,190,171,238,48,3,665,48,0,38,332,-380,93,13,-11,33,28,38,-10,48,5,66,-19,53,-24,57,10,-665,40,50,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"12":[-1406,1092,76,190,171,238,48,3,665,48,0,28,332,-380,53,9,-14,33,28,38,-10,48,5,100,-19,106,-24,106,86,-760,33,80,-19,238,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-57],"21":[-979,1092,76,190,171,238,48,3,665,48,0,38,332,-380,93,13,-11,33,28,38,-10,48,5,66,-19,53,-24,57,10,-665,40,50,-10,0,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,0],"24":[-1549,1092,76,190,171,238,48,3,665,48,0,28,332,-380,100,13,-14,66,28,38,-10,48,5,100,-19,100,-24,66,33,-760,40,53,-19,66,-570,0,0,0,0,-475,0,-142,-238,-950,142,-238,0,95,0,-142,33,-33]}}};
  var PRE = { stock: ['FM 원래 공식', ''], salty: ['Yagobi Stat · 짠물', 'yx-salty'], base: ['Yagobi Stat · 기본', 'yx-base'], generous: ['Yagobi Stat · 후함', 'yx-gen'], salty13: ['Yagobi Stat 1.3 · 짠물', 'yx-salty'], base13: ['Yagobi Stat 1.3 · 기본', 'yx-base'], generous13: ['Yagobi Stat 1.3 · 후함', 'yx-gen'], salty14: ['Yagobi Stat 1.4 · 짠물', 'yx-salty'], base14: ['Yagobi Stat 1.4 · 기본', 'yx-base'], generous14: ['Yagobi Stat 1.4 · 후함', 'yx-gen'] };
  var KO = {"90min Adjuster": "출전 시간 보정", "Goals": "골", "Good Goal Adder": "좋은 골", "Great Goal Adder": "멋진 골", "Decisive Goal": "결승골", "Decisive Late Goal": "막판 결승골", "Cumulative Goal Bonus": "멀티골", "Goals minus xG times 100 (only if negative)": "xG보다 못 넣음", "Assists": "도움", "Cumulative Assist Bonus": "멀티 도움", "Shots": "슈팅", "Shots On Target": "유효 슈팅", "Penalties Scored": "PK 골", "Penalties Missed": "PK 실축", "Key Passes": "키패스", "Passes Completed": "패스 성공", "Passes Incomplete": "패스 실패", "Dribbles": "드리블", "Times Was Fouled": "파울 얻음", "Crosses Completed": "크로스 성공", "Crosses Incompleted": "크로스 실패", "Chances Created": "찬스 메이킹", "Open Play xA": "xA", "Tackles Won": "태클 성공", "Tackles Lost": "태클 실패", "Interceptions": "가로채기", "Fouls Committed": "파울", "Blocks": "슈팅 블록", "Clearances": "걷어내기", "Mistakes Leading to Goals": "실점 이어진 실수", "Possession Won": "볼 탈취", "Aerial Duels Won": "공중볼 승", "Aerial Duels Lost": "공중볼 패", "Clean Sheet": "무실점", "Own Goal": "자책골", "Saves": "선방", "Good Saves Adder": "좋은 선방", "Great Saves Adder": "슈퍼 세이브", "Penalties Saved Adder": "PK 선방", "Penalties Conceded": "PK 내줌", "Keeper less than 5 shot boost": "GK 보정", "Yellow Card": "경고", "Second Yellow Card": "경고 2장", "Red Card": "퇴장", "Team Goals For": "팀 득점", "Team Goals Conceded": "팀 실점"};
  var BITS = [[1, 'GK'], [2, 'SW'], [4, 'RB'], [8, 'LB'], [16, 'CB'], [32, 'RWB'], [64, 'LWB'], [128, 'CDM'], [256, 'RM'], [512, 'LM'], [1024, 'CM'], [2048, 'RW'], [4096, 'LW'], [8192, 'CAM'], [16384, 'ST']];
  // The installer's small file that says which formula is in the game. Missing = FM's stock formula.
  var cfg = 'wait', cfgWait = [], seq = 0;
  (function () {
    var done = function () { if (cfg !== 'wait') return; cfg = 'ok'; var w = cfgWait; cfgWait = []; w.forEach(function (f) { try { f(); } catch (e) { } }); };
    try { var sc = document.createElement('script'); sc.src = '/mod-ystatcfg.js?b=' + Date.now(); sc.onload = done; sc.onerror = done; document.head.appendChild(sc); } catch (e) { done(); }
    setTimeout(done, 2500);
  })();
  function preset() { var c = window.YG_YSTAT; return c && D.tabs[c.preset] ? c.preset : 'stock'; }
  // Which formula was in the game when a match was played: a small history per career, one entry each time the
  // formula is seen to change ({p, from: game date when first seen}). A match counts for the entry it comes after.
  function histKey(d) { return 'yagobi.ystathist.' + (d.career || d.club || ''); }
  function loadH(k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function presetFor(d, r) {
    var k = histKey(d), H = loadH(k), cur = preset(), gd = String(d.gameDate || '').slice(0, 10);
    if ((!H.length || H[H.length - 1].p !== cur) && /^\d{4}-\d{2}-\d{2}$/.test(gd)) { H.push({ p: cur, from: gd }); try { localStorage.setItem(k, JSON.stringify(H.slice(-40))); } catch (e) { } }
    var md = String(r.date || '').slice(0, 10), hit = null;
    H.forEach(function (h) { if (md && md > h.from) hit = h.p; });
    return hit ? { p: hit, known: true } : { p: cur, known: false };
  }
  function n(v) { v = +v; return isFinite(v) ? v : 0; }
  function posOf(p) { var v = Math.floor(n((p.x || {}).Position)) % 32768; for (var i = 0; i < BITS.length; i++) if (v & BITS[i][0]) return BITS[i][1]; return ''; }
  function mins(p) { var x = p.x || {}, mt = x.MatchTime; if (mt == null) return 90; if (x.Position && p.yellow && !p.red && p._mtOff !== true && p.off == null) return 90; /* a booking minute, not a substitution */ mt = n(mt); return x.Position ? Math.max(1, Math.min(90, mt)) : Math.max(1, 90 - mt); }
  function stats(p, sc, conc) {
    var x = p.x || {}, g = function (k) { return n(x[k]); }, s = {};
    s['90min Adjuster'] = mins(p) / 90;
    s['Goals'] = n(p.goals); s['Shots'] = n(p.shots); s['Shots On Target'] = n(p.onTarget); s['Assists'] = n(p.assists);
    s['Key Passes'] = n(p.keyPasses); s['Passes Completed'] = n(p.passesOk); s['Passes Incomplete'] = Math.max(0, n(p.passes) - n(p.passesOk));
    s['Dribbles'] = n(p.dribbles); s['Times Was Fouled'] = g('FoulsAgainst'); s['Crosses Completed'] = g('CrossesCompleted');
    s['Crosses Incompleted'] = Math.max(0, g('CrossAttempts') - g('CrossesCompleted')); s['Open Play xA'] = n(p.xa) * 100;
    s['Tackles Won'] = n(p.tackles); s['Interceptions'] = n(p.interceptions); s['Fouls Committed'] = n(p.fouls);
    s['Blocks'] = g('ShotsBlockedDefending'); s['Clearances'] = g('Clearances'); s['Mistakes Leading to Goals'] = g('GoalMistakes');
    s['Possession Won'] = g('PossessionWon'); s['Aerial Duels Won'] = g('AerialDuelsCompleted');
    s['Aerial Duels Lost'] = Math.max(0, g('AerialDuelsAttempted') - g('AerialDuelsCompleted'));
    s['Clean Sheet'] = conc === 0 ? 1 : 0; s['Saves'] = n(p.saves);
    s['Yellow Card'] = p.yellow && !p.red ? 1 : 0; s['Red Card'] = p.red ? 1 : 0;
    s['Team Goals For'] = sc; s['Team Goals Conceded'] = conc;
    s['Goals minus xG times 100 (only if negative)'] = Math.min(0, (n(p.goals) - n(p.xg)) * 100);
    s['Chances Created'] = g('ChancesCreated');
    return s;
  }
  // One player's rating split into parts. null when his position is not known (substitutes).
  // FM picks the formula row by the tactical role (a box-to-box CM can be rated on the attacking-mid row), and the
  // archive only keeps the position. So learn it: for each position (+ the role bits above the position bits), the
  // row that best matched this career's past ratings under the same formula. Needs 4+ ratings and a clear win (0.1).
  var LR = {};
  function calcRow(row, st) { var t = 6.7; D.names.forEach(function (k, i) { var v = st[k]; if (v && row[i]) t += row[i] * v / 1000; }); return t; }
  function roleKey(p) { var v = Math.floor(n((p.x || {}).Position)); return posOf(p) + ':' + Math.floor(v / 32768); }
  function learned(d, pre) {
    var list = []; try { var st0 = Y.mcStore ? Y.mcStore(d) : (Y.loadJson && Y.careerKey ? Y.loadJson(Y.careerKey(d, 'matches'), {}) : null); list = st0 && Array.isArray(st0.list) ? st0.list : []; } catch (e) { }
    var ck = pre + '|' + list.length + '|' + (d.career || d.club || ''); if (LR[pre] && LR[pre].k === ck) return LR[pre].m;
    var tab = D.tabs[pre], rows = Object.keys(tab), acc = {};
    list.forEach(function (m) {
      if (!m || m.hs == null || m['as'] == null || presetFor(d, m).p !== pre) return;
      [[m.hMen, n(m.hs), n(m['as'])], [m.aMen, n(m['as']), n(m.hs)]].forEach(function (t) { (t[0] || []).forEach(function (p) {
        var pos = posOf(p), a = n(p.rating); if (!pos || !(a > 0) || D.best[pos] == null) return;
        var key = roleKey(p), st = stats(p, t[1], t[2]), o = acc[key] = acc[key] || { n: 0, e: {} }; o.n++;
        rows.forEach(function (ri) { o.e[ri] = (o.e[ri] || 0) + Math.abs(calcRow(tab[ri], st) - a); });
      }); });
    });
    var map = {};
    Object.keys(acc).forEach(function (key) { var o = acc[key], def = String(D.best[key.split(':')[0]]), best = def; if (o.n < 4) return;
      rows.forEach(function (ri) { if (o.e[ri] < o.e[best]) best = ri; }); if (best !== def && (o.e[def] - o.e[best]) / o.n >= 0.1) map[key] = best; });
    LR[pre] = { k: ck, m: map }; return map;
  }
  function explain(p, sc, conc, pre, d) {
    var pos = posOf(p); if (!pos || D.best[pos] == null) return null;
    pre = pre || preset(); var ri = String(D.best[pos]); if (d) { try { ri = learned(d, pre)[roleKey(p)] || ri; } catch (e) { } }
    var row = D.tabs[pre][ri], st = stats(p, sc, conc), parts = [], tot = 6.7;
    D.names.forEach(function (k, i) {
      var v = st[k]; if (!v || !row[i]) return;
      var c = row[i] * v / 1000; tot += c;
      parts.push({ k: k, n: v, w: row[i] / 1000, c: c });
    });
    var actual = n(p.rating), rest = actual > 0 ? actual - Math.max(1, Math.min(10, tot)) : 0;
    return { pos: pos, parts: parts, calc: tot, actual: actual, rest: rest };
  }
  function f2(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2); }
  function fw(v) { var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 0.1 ? a.toFixed(2) : a.toFixed(3)); }
  var PER100 = { 'Open Play xA': 1, 'Goals minus xG times 100 (only if negative)': 1 };
  function label(k) { return KO[k] || k; }
  function cnt(q) { var k = q.k; if (k === '90min Adjuster') return Math.round(q.n * 90) + '분'; if (k === 'Open Play xA') return 'xA ' + (q.n / 100).toFixed(2); if (k === 'Goals minus xG times 100 (only if negative)') return '골−xG ' + (q.n / 100).toFixed(2); if (k === 'Clean Sheet') return ''; return q.n % 1 ? q.n.toFixed(1) : String(q.n); }
  // 🧮 평점 해설 v2 (jacob 12-04 "더 개발해서 알아서 넣어"): for everyone, on FM's own formula unless Yagobi Stat is on.
  // Collapsed: one line per player (position · name · rating · minus|plus bar). Open: where 6.70 went, item by item.
  // Parts are grouped the way a fan reads them: what he did well, what cost him, and what came from the result
  // (team goals, clean sheet) plus the game's inner bonuses that are not in the archive (decisive goal, good goal…).
  var RES = { 'Team Goals For': 1, 'Team Goals Conceded': 1, 'Clean Sheet': 1 };
  function css() {
    if (document.getElementById('yx-css')) return;
    var s = document.createElement('style'); s.id = 'yx-css';
    s.textContent = '.yx-wrap{min-width:0;max-width:100%}.yx-wrap h4{display:flex;justify-content:space-between;align-items:center;gap:8px}'
      + '.yx-hd{display:grid;grid-template-columns:34px minmax(0,1fr) 38px minmax(90px,150px);gap:8px;font-size:11px;opacity:.6;padding:0 6px 4px;border-bottom:1px solid rgba(127,127,127,.18)}.yx-hd .c{display:flex;justify-content:space-between}'
      + '.yx-row{display:block;min-width:0;border-bottom:1px solid rgba(127,127,127,.12);cursor:pointer}.yx-row:last-of-type{border-bottom:0}.yx-row:hover,.yx-row.on{background:rgba(127,127,127,.07)}'
      + '.yx-ln{display:grid;grid-template-columns:34px minmax(0,1fr) 38px minmax(90px,150px);gap:8px;align-items:center;min-height:32px;padding:0 6px}'
      + '.yx-po{font-size:11px;opacity:.6}.yx-nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.yx-nm small{display:block;font-size:11px;font-weight:400;opacity:.7;overflow:hidden;text-overflow:ellipsis}'
      + '.yx-rt{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.yx-rt.hi{color:#3fb950}.yx-rt.lo{color:#f85149}'
      + '.yx-sp{position:relative;height:8px}.yx-sp:before{content:"";position:absolute;left:50%;top:-5px;bottom:-5px;border-left:1px solid rgba(127,127,127,.35)}.yx-sp i{position:absolute;top:0;height:8px}.yx-sp .p{left:50%;background:#3fb950;border-radius:0 2px 2px 0}.yx-sp .m{right:50%;background:#f85149;border-radius:2px 0 0 2px}.yx-sp .b{background:#4a8fd6}'
      + '.yx-det{display:none;padding:2px 6px 10px;min-width:0;max-width:560px;cursor:default}.yx-row.on .yx-det{display:block}'
      + '.yx-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid rgba(127,127,127,.18);border-radius:6px;margin:4px 0 6px}.yx-sum div{padding:5px 8px;border-left:1px solid rgba(127,127,127,.18);min-width:0}.yx-sum div:first-child{border-left:0}.yx-sum b{display:block;font-size:15px;font-variant-numeric:tabular-nums}.yx-sum span{font-size:10.5px;opacity:.65;white-space:nowrap}'
      + '.yx-sec{font-size:10.5px;opacity:.6;margin:6px 0 1px}.yx-it{display:grid;grid-template-columns:minmax(0,170px) minmax(60px,1fr) 46px;gap:8px;align-items:center;height:21px;font-size:12px}.yx-it>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yx-it em{font-style:normal;font-size:11px;opacity:.55;margin-left:4px}'
      + '.yx-tr{position:relative;height:8px}.yx-tr:before{content:"";position:absolute;left:30%;top:-6px;bottom:-6px;border-left:1px solid rgba(127,127,127,.3)}.yx-tr i{position:absolute;top:0;height:8px;border-radius:2px}.yx-tr .p{left:30%;background:#3fb950}.yx-tr .m{right:70%;background:#f85149}.yx-tr .b{left:30%;background:#4a8fd6}.yx-tr .bm{right:70%;background:#4a8fd6}'
      + '.yx-v{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.yx-wrap .p-t{color:#3fb950}.yx-wrap .m-t{color:#f85149}.yx-wrap .b-t{color:#4a8fd6}'
      + '.yx-eq{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px solid rgba(127,127,127,.18);font-size:12px;font-variant-numeric:tabular-nums}.yx-eq b{font-size:13px}'
      + '.yx-tag{font-size:11px;padding:1px 7px;border-radius:4px;background:rgba(127,127,127,.15);white-space:nowrap}.yx-tag.yx-base,.yx-tag.yx-salty,.yx-tag.yx-gen{background:#2f6f4a;color:#fff}.yx-tag.warn{background:rgba(217,164,65,.18);color:#d9a441}'
      + '.yx-note{font-size:11px;opacity:.6;margin:6px 2px 0}.yx-more{display:block;width:100%;margin-top:4px;font-size:12px}';
    document.head.appendChild(s);
  }
  function split(e) {
    var own = function (q) { return q.k !== '90min Adjuster' && !RES[q.k]; };
    var up = e.parts.filter(function (q) { return own(q) && q.c > 0; }).sort(function (a, b) { return b.c - a.c; });
    var dn = e.parts.filter(function (q) { return own(q) && q.c < 0; }).sort(function (a, b) { return a.c - b.c; });
    var res = e.parts.filter(function (q) { return RES[q.k]; });
    var adj = e.parts.filter(function (q) { return q.k === '90min Adjuster'; })[0];
    var sum = function (L) { return L.reduce(function (t, q) { return t + q.c; }, 0); };
    var R = sum(res) + (e.actual > 0 ? e.rest : 0);
    return { up: up, dn: dn, res: res, P: sum(up), M: sum(dn), R: R, base: 6.7 + (adj ? adj.c : 0), adj: adj };
  }
  function item(lab, cn, c, kind, scale) {
    var w = Math.min(70, Math.abs(c) / scale * 70).toFixed(1), cls = kind === 'b' ? (c < 0 ? 'bm' : 'b') : c < 0 ? 'm' : 'p';
    cn = String(cn || '').replace(/^xA /, '');
    return '<div class="yx-it"><span>' + esc(lab) + (cn ? '<em>' + esc(cn) + '</em>' : '') + '</span><span class="yx-tr"><i class="' + cls + '" style="width:' + w + '%"></i></span><span class="yx-v ' + (kind === 'b' ? 'b' : c < 0 ? 'm' : 'p') + '-t">' + f2(c) + '</span></div>';
  }
  function detHtml(e) {
    var S = split(e), all = S.up.concat(S.dn, S.res), mx = 0.3;
    all.forEach(function (q) { mx = Math.max(mx, Math.abs(q.c)); }); if (e.actual > 0) mx = Math.max(mx, Math.abs(e.rest));
    var one = function (q, kind) { return item(label(q.k), cnt(q), q.c, kind, mx); };
    var fin = e.actual > 0 ? e.actual : e.calc;
    var h = '<div class="yx-sum"><div><b>' + S.base.toFixed(2) + '</b><span>출발점</span></div><div><b class="p-t">' + f2(S.P) + '</b><span>잘한 것</span></div><div><b class="m-t">' + f2(S.M) + '</b><span>아쉬운 것</span></div><div><b class="b-t">' + f2(S.R) + '</b><span>결과 · 보너스</span></div></div>';
    if (S.up.length) h += '<p class="yx-sec">점수를 올린 것</p>' + S.up.slice(0, 8).map(function (q) { return one(q); }).join('') + (S.up.length > 8 ? item('기타 ' + (S.up.length - 8) + '개', '', S.up.slice(8).reduce(function (t, q) { return t + q.c; }, 0), '', mx) : '');
    if (S.dn.length) h += '<p class="yx-sec">점수를 깎은 것</p>' + S.dn.slice(0, 6).map(function (q) { return one(q); }).join('') + (S.dn.length > 6 ? item('기타 ' + (S.dn.length - 6) + '개', '', S.dn.slice(6).reduce(function (t, q) { return t + q.c; }, 0), '', mx) : '');
    if (S.res.length || (e.actual > 0 && Math.abs(e.rest) >= 0.005)) {
      h += '<p class="yx-sec">경기 결과 · 게임 속 보너스</p>' + S.res.map(function (q) { return one(q, 'b'); }).join('');
      if (e.actual > 0 && Math.abs(e.rest) >= 0.005) h += item('게임 속 보너스', e.rest > 0 ? '결승골 · 좋은 골 · 기대 이상 승리 등' : '반올림 · 기록에 없는 감점', e.rest, 'b', mx);
    }
    h += '<div class="yx-eq"><span>' + S.base.toFixed(2) + ' <span class="p-t">' + f2(S.P) + '</span> <span class="m-t">' + f2(S.M) + '</span> <span class="b-t">' + f2(S.R) + '</span> = <b>' + fin.toFixed(1) + '</b></span>'
      + '<span class="yx-tag" title="출발점 6.70에서 출전 시간 보정 ' + f2(S.adj ? S.adj.c : 0) + '(' + (S.adj ? Math.round(S.adj.n * 90) : 90) + '분)을 뺀 값이 출발점이에요">'
      + (e.actual > 0 ? (Math.abs(e.rest) <= 0.15 ? '공식으로 거의 다 설명돼요' : '보너스 ' + f2(e.rest) + ' 포함') : '공식 계산값') + '</span></div>';
    return h;
  }
  function rowHtml(p, e) {
    var S = split(e), r = e.actual > 0 ? e.actual : e.calc, sc = 1.6;
    var top = S.up.concat(S.dn).sort(function (a, b) { return Math.abs(b.c) - Math.abs(a.c); }).slice(0, 2)
      .map(function (q) { return label(q.k) + ' ' + f2(q.c); }).join(' · ');
    var pw = Math.min(50, Math.max(0, S.P + Math.max(0, S.R)) / sc * 50), mw = Math.min(50, (-S.M + Math.max(0, -S.R)) / sc * 50), bw = Math.min(pw, Math.max(0, S.R) / sc * 50);
    return '<div class="yx-row"><div class="yx-ln"><span class="yx-po">' + esc(e.pos) + '</span><span class="yx-nm">' + esc(Y.cleanName ? Y.cleanName(p.name) : p.name) + '<small>' + esc(top || '기록 없음') + '</small></span>'
      + '<span class="yx-rt' + (r >= 7.5 ? ' hi' : r < 6.5 ? ' lo' : '') + '">' + r.toFixed(1) + '</span>'
      + '<span class="yx-sp" title="빨강 = 깎은 것 ' + f2(S.M) + ' · 초록 = 잘한 것 ' + f2(S.P) + ' · 파랑 = 결과 · 보너스 ' + f2(S.R) + '"><i class="m" style="width:' + mw.toFixed(1) + '%"></i><i class="p" style="width:' + (pw - bw).toFixed(1) + '%"></i>'
      + (bw > 0 ? '<i class="b" style="left:' + (50 + pw - bw).toFixed(1) + '%;width:' + bw.toFixed(1) + '%"></i>' : '') + '</span></div>'
      + '<div class="yx-det">' + detHtml(e) + '</div></div>';
  }
  // What is in the game file now, asked once from Yagobi.exe (another rating mod = "other": we warn, since our
  // numbers then use FM's stock weights).
  var asked = false;
  function askHost() { if (asked) return; asked = true; try { if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage('ystat:get'); } catch (e) { } }
  // The card in the match report: our players, best first; a row opens to the full split. Long lists show 11 + more.
  function card(d, r) {
    if (!r) return '';
    if (cfg === 'wait') {
      var id = 'ysw' + (++seq);
      cfgWait.push(function () { var el0 = document.getElementById(id); if (!el0) return; var t = document.createElement('div'); t.innerHTML = card(d, r); el0.replaceWith.apply(el0, Array.prototype.slice.call(t.childNodes)); });
      return '<div id="' + id + '"></div>';
    }
    css(); askHost();
    var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, men = (mh ? r.hMen : r.aMen) || [];
    var sc = n(mh ? r.hs : r['as']), conc = n(mh ? r['as'] : r.hs), PF = presetFor(d, r), pre = PF.p;
    var L = men.map(function (p) { return { p: p, e: explain(p, sc, conc, pre, d) }; }).filter(function (o) { return o.e; });
    if (!L.length) return '';
    L.sort(function (a, b) { return (b.e.actual || b.e.calc) - (a.e.actual || a.e.calc); });
    var skipped = men.length - L.length, other = window.YG_YSTAT_CUR === 'other' && pre === 'stock';
    var tag = other ? '<span class="yx-tag warn" title="게임에 다른 평점 모드(예: Realistic Football)가 깔려 있어요. 해설은 FM 원래 공식 기준이라 실제 평점과 조금 다를 수 있어요">다른 평점 모드 감지</span>'
      : '<span class="yx-tag ' + PRE[pre][1] + '"' + (PF.known ? '' : ' title="이 경기 때 어떤 공식이었는지 기록이 없어서 지금 공식으로 계산했어요"') + '>' + PRE[pre][0] + (PF.known || pre === 'stock' ? '' : ' · 지금 공식') + '</span>';
    var more = L.length > 11;
    return '<div class="card gmd-c yx-wrap"><h4><span>🧮 평점 해설</span><small>' + tag + '</small></h4>'
      + '<div class="yx-hd"><span>위치</span><span>선수 · 가장 큰 이유</span><span style="text-align:right">평점</span><span class="c"><span>−</span><span>+</span></span></div>'
      + L.map(function (o, i) { var h = rowHtml(o.p, o.e); return more && i >= 11 ? h.replace('<div class="yx-row">', '<div class="yx-row yx-x" hidden>') : h; }).join('')
      + (more ? '<button type="button" class="ghost yx-more">더보기 ▾ (' + (L.length - 11) + '명)</button>' : '')
      + '<p class="yx-note">줄을 누르면 6.70에서 어떻게 이 점수가 됐는지 펼쳐져요.' + (skipped ? ' 위치 정보가 없는 교체 선수 ' + skipped + '명은 빠졌어요.' : '') + '</p></div>';
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var mb = e.target.closest('.yx-more'); if (mb) { var w = mb.closest('.yx-wrap'); [].forEach.call(w.querySelectorAll('.yx-x'), function (x) { x.hidden = false; }); mb.remove(); return; }
    if (e.target.closest('.yx-det')) return;
    var row = e.target.closest('.yx-row'); if (row) row.classList.toggle('on');
  });
  Y.mods.ystat = { card: card, explain: explain, preset: preset };
})();
