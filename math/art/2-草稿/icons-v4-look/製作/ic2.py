from ic0 import *
def medal(star):
    def f(g):
        rows(g,'''
0-1 d5 c7 a11 _13 c21 a25 _29
2-3 d6 c8 a12 _14 c20 a24 _28
4-5 d7 c9 a13 _15 c19 a23 _27
6-7 d8 c10 a14 _16 c18 a22 _26
8-9 d9 c11 a15 _17 c17 a21 _25
10-11 d10 c12 a16 c17 a20 _24
''')
        disc(g,16.5,21.5,11,'8','7','9',2.6); disc(g,16.5,21.5,8,'9'); disc(g,16.5,21.5,7.3,'8','7',None,3)
        if star:
            SX='''
.....L.....
.....L.....
....LLL....
LLLLLLLLLLL
.LLLLLLLLL.
..LLLLLLL..
...LLLLL...
..LLLLLLL..
..LLL.LLL..
.LL.....LL.
'''
            st(g,SX,12,18,{'L':'9'}); st(g,SX,11,17)
    return f
I('medal',medal(False)); I('medalStar',medal(True))
I('flame','''
0 k17 _19
1 k16 _19
2 k15 O17 _20
3 k14 O17 _21
4 k13 O16 k21 _22
5 k12 O16 k21 _22
6 k11 O15 k22 _23
7 k10 O14 k22 _24 k27 _28
8 k9 O13 k23 _24 k26 _28
9 k7 O12 k23 _25 k26 _29
10 k6 O11 g17 O19 k24 O26 _29
11 k5 O10 g16 O20 k25 O26 k28 _30
12 k5 O9 g15 O20 _28 k28 _30
13 k4 O8 g14 O21 k29 _31
14 k4 O7 g13 O22 k29 _31
15 k3 O7 g12 y16 g18 O23 k29 _32
16 k3 O6 g11 y15 g19 O24 k30 _32
17 k2 O6 g10 y14 g19 O25 k30 _32
18 k2 O5 g10 y13 g20 O26 k30 _33
19 k2 O5 g9 y13 W16 y18 g21 O26 k30 _33
20-21 k2 O5 g9 y12 W15 y19 g22 O26 k30 _33
22-23 k2 O5 g8 y12 W14 y20 g23 O27 k30 _33
24 k2 O6 g9 y12 W14 y21 g23 O27 k30 _33
25 k3 O6 g9 y12 W14 y21 g23 O27 k30 _32
26 k3 O7 g10 y13 W15 y20 g23 O26 k29 _32
27 k4 O8 g11 y14 W16 y19 g22 O26 k29 _31
28 k5 O9 g12 y15 g21 O25 k28 _30
29 k6 O10 g14 g20 O24 k27 _29
30 k8 O13 k24 _27
31 k11 _24
''')
I('check','''
4 l28 _31
5 l27 f30 _32
6 l26 f29 _33
7 l25 f28 r32 _33
8 l24 f27 r31 _33
9 l23 f26 r30 _32
10 l22 f25 r29 _31
11 l21 f24 r28 _30
12 l20 f23 r27 _29
13 l4 _6 l19 f22 r26 _28
14 l3 f6 _7 l18 f21 r25 _27
15 l2 f5 _8 l17 f20 r24 _26
16 l1 f5 _9 l16 f19 r23 _25
17 l1 f4 _10 l15 f18 r22 _24
18 l2 f5 _11 l14 f17 r21 _23
19 r2 l3 f6 _12 l13 f16 r20 _22
20 r3 l4 f7 f15 r19 _21
21 r4 l5 f8 r18 _20
22 r5 l6 f9 r17 _19
23 r6 l7 f10 r16 _18
24 r7 l8 f11 r15 _17
25 r8 f9 r14 _16
26 r9 _15
27 r10 _14
28 r11 _13
''')
ME='''
..............AAAAAAA.............
............AAAAMMMMMM............
..........AAAAMMMMMMMMMM..........
.........AAAMMMMMMMMMMMDD.........
........AAAMMMMMDMMMMMMMDD........
.......AAAMMMMMDMMMMMMMMMDD.......
.......AAMMMMMDMMMMMMMMMMDD.......
......AAMMMMMDMMMMMMMMMMMDD.......
......AMMDyyyyyygggggggggjj.......
......DD..yyygggggggggggjjj.......
.....AAAAAMMMMMMMMMMMMMMMMMDD.....
...AAAAAMMMMMMMMMMMMMMMMMMMMMDD...
.AAAAMMMMMDDDDDDDDDDDDDDDMMMMMDDD.
AAAMMMDDDDDbbbbbbbbbbbbDDDDDMMMMDD
AAMMDDDDbbbccccccccccccbbbDDDDMMDD
.AMMDDDbbccbcccbccccbcccbccbbDDDD.
...DDbbccbbcccbccccbcccbbccbbDD...
....bbccbbcccbbccccbbcccbbccbb....
....bbccbbnnnnbccccbnnnnbbccbb....
....bbccbxxxxxxnnnnxxxxxxbccbb....
....bbccbxWxWxxnnnnxWxxWxbccbb....
....bbccbxWxxxxnnnnxxxxWxbccbb....
....bbccbxWxccxnnnnxccxWxbccbb....
....bbccbxncccnnnnnncccnxbccbb....
....bbccbxppnnnnnnnnnnppxbccbb....
....bbccbbppnnnxnnxnnnppbbccbb....
....bbccccbnnnnnxxnnnnnbccccbb....
....yygccbbbnnnnnnnnnnbbbccgyy....
....bbcccbMMwwwppppwwwMDbcccbb....
...bbccccbMMMwwwyywwwMMDbccccbb...
...bbcccbAMMMMwyyggwMMMDDbcccbb...
...bbccbAAMMMMMygjMMMMMMDDbccbb...
....bbb.AAMMMMMMgMMMMMMMDD.bbb....
.........MMMMMMMMMMMMMMMD.........
'''
assert all(len(l)==34 for l in ME.split()),[(i,len(l)) for i,l in enumerate(ME.split()) if len(l)!=34]
MEB='\n'.join(ME.strip('\n').split('\n')[:19])+'''
......bbcxxxxxxnnnnxxxxxxcbb......
......bbcxWxWxxnnnnxWxxWxcbb......
......bbcxWxxxxnnnnxxxxWxcbb......
......nbbxWxccxnnnnxccxWxbbn......
......nnbnncccnnnnnncccnnbnn......
.......nbnppnnnnnnnnnnppnbn.......
........bnpnnnnxnnxnnnnpnb........
.........nnnnnnnxxnnnnnnn.........
..........pnnnnnnnnnnnnp..........
.........MMwwwppppppwwwMD.........
.......AAMMMMwwwyywwwMMMMDD.......
......AAMMMMMMwyggwMMMMMMDD.......
.....AAMMMMMMMMygjMMMMMMMMDD......
.....AMMMMMMMMMMgMMMMMMMMMMD......
.....MMMMMMMMMMMMMMMMMMMMMMM......
'''
assert all(len(l)==34 for l in MEB.split()),[(i,len(l)) for i,l in enumerate(MEB.split()) if len(l)!=34]
I('me-boy',(MEB,0,0,dict(A='4',M='5',D='6',x='1',b='2',c='3',n='0',p='Z',W='L')))
I('me',(ME,0,0,dict(A='4',M='5',D='6',x='1',b='2',c='3',n='0',p='Z',W='L')))
I('notebook','''
1 h3 k5 _29
2 h3 k5 h28 _30
3-28 h3 k5 h7 w8 _27 e27 m28 h29 _31
3 h3 k5 h7 w8 m27 h29 _30
5 h3 k5 h7 w8 k11 _20 e27 m28 h29 _31
8 h3 k5 h7 w8 G11 _24 e27 m28 h29 _31
11 h3 k5 h7 w8 G11 _22 e27 m28 h29 _31
29 h3 k5 h7 m8 h29 _31
30 h3 k5 _30
31 h4 _30
''','''
4 T1 S2 T4 _6
10 T1 S2 T4 _6
16 T1 S2 T4 _6
22 T1 S2 T4 _6
28 T1 S2 T4 _6
''','''
5 k11 _20
8 w20 _27
8 G11 _23
11 G11 _20
''',('''
kk.......kk
kkk.....kkk
.kkk...kkk.
..kkk.kkk..
...kkkkk...
....kkk....
...kkkkk...
..kkk.kkk..
.kkk...kkk.
kkk.....kkk
kk.......kk
''',12,15))
I('tower','''
0 y16 _18
1 y15 g17 _19
2 y16 g17 _18
3 d16 a17 _18
4 d15 c16 a18 _19
5 d15 c16 a18 _19
6 d14 c16 a19 _20
7 d13 c15 a19 _21
8 d13 c15 a20 _21
9 d12 c15 a20 _22
10 d11 c14 a20 _23
11 d10 c14 a21 _24
12 d9 c13 a22 _25
13 y8 g14 j22 _26
14 m10 _24
15-29 w10 e13 m21 _24
16-20 w10 e13 a15 _19 e19 m21 _24
16 w10 e13 e15 a16 _18 e18 m21 _24
17-20 w10 e13 a15 D16 _18 a18 _19 e19 m21 _24
21 w10 e13 g14 j19 e20 m21 _24
22 d2 c4 _9 w10 e13 m21 _24 c26 a29 _32
23 d1 c4 a9 w10 e13 m21 _24 c25 a29 _33
24 y1 g5 j9 w10 e13 m21 _24 g25 j30 _33
25-29 w2 e4 m8 w10 e13 m21 _24 e25 m29 _32
26-27 w2 e4 a5 _7 m8 w10 e13 m21 _24 e25 a28 _30 m30 _32
30-31 w1 e8 m24 _33
'''.replace('w10 e13 a15 _19 e19','w10 e13'),'''
26-29 q14 p15 o18 _20
25 q15 p16 o17 _19
24 p15 _19
29 q14 p15 o18 _20
''')
I('calendar','''
3 h2 _32
4-9 R2 k5 h30 _32
4 R2 _32
10 h2 _32
11-29 w2 e27 m30 _32
30 m2 _32
''','''
0 S8 T10 _11 S23 T25 _26
1-5 S8 T9 Q10 _11 S23 T24 Q25 _26
6 h7 _12 h22 _27
''','''
14-17 G5 _9 G11 _15 G17 _21 G23 _27
20-23 G5 _9 G11 _15
26-28 G5 _9 G11 _15
'''.replace('G','F'),(S9.replace('y','y'),19,19))
I('go','''
4 y16 _18
5 y16 g17 _19
6 y16 g18 _20
7 y16 g18 _21
8 y16 g19 _22
9 y16 g20 _23
10 y2 g17 _24
11 y2 W4 y9 g18 _25
12 y2 W4 y9 g19 _26
13 y2 g6 _27
14 y2 g5 _28
15 y2 g5 _29
16 y2 g5 _30
17 g2 j29 _30
18 g2 j28 _29
19 g2 j26 _28
20 g2 j24 _27
21 j2 g16 j23 _26
22 j2 g16 j22 _25
23 j2 g16 j21 _24
24 g16 j20 _23
25 g16 j20 _22
26 g16 j19 _21
27 g16 j18 _20
28 j16 _19
29 j16 _18
''')
I('lock','''
1 T12 _22
2 S10 T14 Q22 _24
3 S9 T13 Q22 _25
4 S8 T11 Q13 _21 T21 Q23 _26
5 S8 T10 Q11 _13 T22 Q24 _26
6-13 S7 T10 Q11 _12 T22 Q25 _27
14 x4 _30
15 y4 g6 j28 _30
16 y3 W6 y9 g12 j28 _31
17-28 y3 g6 j28 _31
19-22 y3 g6 x14 _20 g20 j28 _31
18 y3 g6 x15 _19 g19 j28 _31
23 y3 g6 x15 _19 g19 j28 _31
24-26 y3 g6 x16 _18 g18 j28 _31
27 y3 g6 x15 _19 g19 j28 _31
29 g3 j25 _31
30 j4 _30
''')
I('hanger','''
1 S15 T17 _20
2 S14 T16 Q19 _21
3 S13 T15 _16 T18 Q20 _22
4 S13 T14 _15 T19 Q20 _22
5 T19 Q20 _22
6 S18 T19 Q20 _21
7 S17 T18 Q19 _20
8 S16 T17 Q18 _19
9-11 S15 T16 Q18 _19
12 q14 p17 _20
13 q12 p16 o20 _22
14 q10 p15 o22 _24
15 q8 p13 o17 p19 o24 _26
16 q6 p11 o15 _17 _18 p18 o20 p22 o26 _28
17 q5 p9 o12 _15 p20 p24 o28 _29
18 q3 p7 o10 _12 p22 p26 o29 _31
19 q2 p5 o8 _10 p24 p28 o30 _32
20 q1 p4 o6 _8 p26 p29 o31 _33
21 q0 F4 _30 p30 o32 _34
22 q0 q3 _30 p30 o32 _34
23 q0 p3 o31 _34
24 p0 o30 _34
25 o1 _33
''')
I('map','''
2 E4 _11 
3 w2 E6 _12 e24 _31
4 w2 E7 G11 F12 e15 _22 e22 m31 _32
5-27 w2 E8 G11 F12 E14 G21 w22 E26 m31 _32
28 w2 E7 G11 F12 E15 G21 w22 E27 _32
29 m2 _9 F12 E15 G21 _22 m24 _32
30 m13 _21
''','''
7 f4 _8
8 l4 f5 r9 _10
9 l4 f6 r9 _10
10 f5 r8 _9
21 f24 _29
22 l23 f25 r29 _30
23 l23 f26 r29 _30
24 f24 r28 _29
''','''
23-24 k5 _8
20-21 k8 _11
17-18 k12 _15
15-16 k16 _19
13-14 k20 _21
''',('''
kk...kk
kkk.kkk
.kkkkk.
..kkk..
.kkkkk.
kkk.kkk
kk...kk
''',23,8))
I('gear','''
0 S14 T17 _20
1 S13 T16 Q20 _21
2 S13 T16 Q20 _21
3 S6 T8 _9 S13 T16 Q20 _21 T25 Q27 _28
4 S5 T8 _10 S12 T17 Q21 _22 T24 Q27 _29
5 S4 T8 S11 T21 T24 Q28 _30
6 S3 T8 S9 T24 Q28 _31
7 S4 T10 Q27 _30
8 S5 T10 Q27 _29
9 S6 T11 Q26 _28
10 S6 T10 Q13 _21 T21 Q26 _28
11 S5 T9 Q12 _14 _20 T22 Q26 _29
12 S5 T9 Q11 _13 _21 T23 Q27 _29
13 S1 T8 Q10 _12 _22 T23 Q28 _33
14 S0 T8 Q10 _12 _22 T23 Q30 _34
15-18 S0 T8 Q10 _11 _23 T23 Q31 _34
19 S0 T8 Q10 _12 _22 T23 Q30 _34
20 T1 Q10 _12 _22 T23 Q28 _33
21 T5 Q11 _13 _21 T22 Q27 _29
22 T5 Q12 _14 _20 T21 Q26 _29
23 T6 Q12 T13 Q25 _28
24 T6 Q24 _28
25 T5 Q24 _29
26 T4 Q8 T11 Q23 _30
27 T3 Q8 T9 Q21 _31
28 T4 Q8 _10 T11 Q20 _23 Q24 _30
29 T5 Q7 _10 T12 Q19 _22 Q24 _29
30 Q6 _9 T13 Q18 _21 Q25 _28
31 T13 Q18 _21
32 Q13 _21
33 Q14 _20
''')
I('door','''
0 q11 _23
1 q8 p12 o22 _26
2 q6 p10 o24 _28
3 q5 p8 x11 _23 o24 _29
4 q4 p7 x9 _25 o25 _30
5 q4 p6 x8 F11 _23 G23 x25 _26 o26 _30
6 q3 p6 x7 F9 G24 x26 _27 o27 _31
7-30 q3 p6 x7 F8 E9 F13 G25 x26 _27 o27 _31
8-30 q3 p6 x7 F8 E9 F13 q14 F15 q20 F21 G24 x26 _27 o27 _31
11-12 q3 p6 x7 y8 g14 j22 x26 _27 o27 _31
25-26 q3 p6 x7 y8 g14 j22 x26 _27 o27 _31
17-18 q3 p6 x7 F8 E9 F13 q14 F15 q20 F21 y22 g23 j24 x26 _27 o27 _31
19 q3 p6 x7 F8 E9 F13 q14 F15 q20 F21 g22 j24 x26 _27 o27 _31
31 q1 p6 o27 _33
32 p1 o20 _33
''')
I('cloud','''
5 L14 _21
6 L12 S20 _24
7 L10 S20 _25
8 L9 S20 T24 _26
9 L8 S20 T25 _27
10 L8 S20 T25 _27
11 L4 S20 T26 _29
12 L3 S21 T28 _31
13 L2 S21 T29 _32
14 L1 S22 T30 _33
15-18 L0 S23 T31 _34
19 L0 S22 T30 _34
20 L1 S20 T29 _33
21 S1 T26 _33
22 S2 T24 _32
23 T4 _30
''','''
9 c16 _18
10 d15 c17 _19
11 d14 c17 _20
12 d13 c17 _21
13 d12 c17 _22
14 d11 c17 a22 _23
15-20 d14 c16 a19 _20
''')
I('exp','''
0 i16 D17 _18
1 i16 D17 _18
2 i16 D17 _18
3 i15 D17 _19
4 i15 D17 _19
5 i15 D17 _19
6 i14 W15 D17 _20
7 i14 W15 D17 _20
8 i13 W14 i16 D17 _21
9 i13 W14 i16 D17 _21
10 i12 W14 i16 D17 B21 _22
11 i11 W13 i16 D17 B21 _23
12 i9 W12 i16 D17 B22 _25
13 i6 W11 i16 D17 B23 _28
14 i3 W10 i15 D17 B25 _31
15 i0 W9 i14 D17 B28 _34
16 i0 D6 i12 W15 D19 B26 _34
17 D0 B17 _34
18 D3 B17 _31
19 D6 B17 _28
20 D9 B17 _25
21 D11 B17 _23
22 D12 B17 _22
23 D13 B17 _21
24 D13 B17 _21
25 D14 B17 _20
26 D14 B17 _20
27-29 D15 B17 _19
30-32 D16 B17 _18
''')
def paw(g):
    for x,y,r in ((5,12.5,4.3),(12,6,4.8),(21,6,4.8),(28,12.5,4.3)): disc(g,x,y,r,'k','R','h',2.4)
    rows(g,'''
14 R14 k16 _20
15 R12 k15 h21 _22
16 R11 k14 h22 _23
17 R10 k13 h23 _24
18 R9 k13 h24 _25
19 R8 k12 h25 _26
20 R7 k11 h26 _27
21 R6 k10 h27 _28
22-26 R5 k9 h27 _29
27 k6 h26 _28
28 k8 h23 _26
''')
    rows(g,'''
17 P13 _16
18 P12 _15
19 P11 _13
9 P3 _5
10 P3 _4
3 P10 _12 P19 _21
4 P9 _11 P18 _20
9 P26 _28
''')
I('paw',paw)
I('house','''
2 d16 a17 _18
3 d14 c16 a18 _20
4 d12 c15 a19 _22
5 d11 c14 a20 _23
6 d9 c13 a21 _25
7 d8 c12 a22 _26
8 d6 c11 a23 _28
9 d5 c10 a24 _29
10 d3 c9 a25 _31
11 d2 c8 a26 _32
12 y1 g9 j25 _33
13 j2 m5 _29 j29 _32
14-29 w5 e8 m26 _29
30-31 m3 _31
''','''
1-6 k23 h25 _27
1 k22 h25 _28
''','''
16 x7 _15
17-22 x7 W8 i10 D11 x14 _15
19 x7 _15
17-22 x10 _11
23 q6 o14 _16
18 o19 _25
19 o18 q19 p21 o25 _26
20-29 o18 q19 p21 o25 _26
25 o18 q19 p21 g23 o25 _26
24 o18 q19 p21 y23 o25 _26
''')
I('wish','''
1 i13 _15
2 i12 D14 _16
3 i12 D14 _16
4 i11 D14 _17
5 i11 D14 B16 _17
6 i10 D13 B17 _18
7 i9 D13 B18 _19
8 i9 D12 B19 _20
9 i8 D12 B19 _20
10 i7 D11 B20 _21
11 i6 D11 B21 _22
12 i6 D10 B21 _22
13 i5 W6 i9 D10 B22 _23
14 i4 W6 i9 D11 B23 _24
15 i4 W5 i8 D10 B23 _24
16 i3 W5 i8 D10 B24 _25
17-18 i3 W4 i7 D9 B24 _25
19-22 i2 W4 i6 D9 B24 _26
23-24 i2 D8 B24 _26
25 i3 D8 B23 _25
26 i3 D8 B22 _25
27 i4 D9 B21 _24
28 i5 D10 B20 _23
29 D7 B18 _21
30 B9 _19
''',(S15,18,0))
I('heart','''
3 R5 k7 _13 R21 k23 _29
4 R3 k5 _15 R19 k21 h29 _31
5 R2 k4 h15 _16 R18 k20 h30 _32
6 R1 P4 k9 h16 _17 R17 k19 h31 _33
7 R1 P3 k9 h16 k18 h31 _33
8 R0 P2 k8 h31 _34
9-10 R0 P2 k7 h31 _34
11 R0 P2 k5 h31 _34
12-14 R0 k3 h31 _34
15 R0 k3 h30 _34
16 R1 k4 h29 _33
17 R1 k4 h28 _33
18 R2 k5 h27 _32
19 R3 k6 h26 _31
20 k4 h25 _30
21 k5 h24 _29
22 k6 h23 _28
23 k7 h22 _27
24 k8 h21 _26
25 k9 h20 _25
26 k10 h19 _24
27 k11 h19 _23
28 k12 h18 _22
29 k13 h18 _21
30 k15 h17 _19
31 h16 _18
''')
I('star','''
0 y16 g17 _18
1 y15 g17 _19
2 y15 g17 _19
3 y14 g17 _20
4 y14 g18 _20
5 y13 g18 _21
6 y13 g18 _21
7 y12 g18 _22
8 y12 g19 _22
9 y11 g19 _23
10 y11 g19 _23
11 y0 W12 y16 g20 _34
12 y1 W11 y15 g21 j32 _33
13 y2 W11 y14 g21 j31 _32
14 y3 W10 y13 g22 j30 _31
15 y5 g22 j28 _29
16 y6 g22 j27 _28
17 y7 g22 j26 _27
18 y8 g22 j25 _26
19 y8 g21 j25 _26
20-21 y8 g20 j25 _26
22-23 y7 g19 j26 _27
24 y7 g15 j19 g20 j26 _27
25 y6 g13 j16 _18 j18 g21 j27 _28
26 y6 g11 j14 _20 j20 g23 j27 _28
27 y5 g9 j12 _22 j22 g25 j28 _29
28 y5 g7 j10 _24 j24 _29
29 y4 g6 j8 _26 j26 _30
30 g4 j6 _28 j28 _30
''')
def coin(g):
    disc(g,16.5,16.5,16.4,'8','7','9',3); disc(g,16.5,16.5,12.6,'9'); disc(g,16.5,16.5,11.8,'8','7',None,3)
    rows(g,'''
8 i16 D17 _18
9 i15 D17 _19
10 i14 D17 _20
11 i13 W14 i16 D17 B20 _21
12 i12 W13 i16 D17 B21 _22
13 i11 W12 i15 D17 B22 _23
14 i10 W11 i14 D18 B23 _24
15 i9 W10 i13 D19 B24 _25
16 i9 D11 i13 W14 D20 B24 _25
17 D9 B17 _25
18 D9 B17 _25
19 D10 B18 _24
20 D11 B18 _23
21 D12 B18 _22
22 D13 B17 _21
23 D14 B17 _20
24 D15 B17 _19
25 B16 _18
''')
I('coin',coin)

def recolor(n,m):
    for y in IC[n]:
        for x,c in enumerate(y): y[x]=m.get(c,c)
recolor('calendar',dict(j='g',R='k')); recolor('tower',dict(d='c',q='p',j='g')); recolor('house',dict(d='c',W='i',j='g',y='g',q='p',o='x',h='x'))
