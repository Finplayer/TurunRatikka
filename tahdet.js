// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Tähdet: Tycho-2 (Høg ym. 2000, VizieR I/259), pääluettelo ja lisäosa 1.
// https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=I/259
// https://metadata.ftp-master.debian.org/changelogs/main/t/tycho2/tycho2_2-4_copyright
// Tähtiaineiston poiminta, Johnson-värimuunnos, ominaisliike, prekessio ja kvantisointi: koe/tahdet.py.
// Tähtiaineisto: BSD-2-Clause.
// Copyright 2000 Hog E., Fabricius C., Makarov V.V., Urban S., Corbin T.,
// Wycoff G., Bastian U., Schwekendiek P., Wicenec A. All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions are met:
//
// 1. Redistributions of source code must retain the above copyright
// notice, this list of conditions and the following disclaimer.
//
// 2. Redistributions in binary form must reproduce the above copyright
// notice, this list of conditions and the following disclaimer in the
// documentation and/or other materials provided with the distribution.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
// IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED
// TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A
// PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
// HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
// SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED
// TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
// PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
// LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
// NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
// SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
import * as THREE from 'three';

// Kuusi tavua tähteä kohti: RA ja Dec (J2027.0), V ja B−V. Tuottaa koe/tahdet.py.
const LUETTELO = `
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
h1WoeudyIiAwsud0ME4AXecYwOzmUec+QVZrp+dt2srFreeFSnad1+j/o6+34egf1Xx7J+hq1E7hZOgefNEYdugfi6R/K+gbTHCq
F+iTGNi7legmIyTCveglGdh3tOgqDAFEceiQjHrZg+hjoyrP2egdt1Jn0+gn5W6oIOgaKxLmuegchpeiaOiVog0/Hug8/wcWw+gs
IUqoOuiUYIZf4+h5jxsDWOgeDTl2n+hfaC1Ejehbpa2m6+g3cq01MuhkbEvpeegVIvTNveiLlS78puhuipFss+gvcqcBXuh7Y6rC
zegy2vAMKOiKfT86z+gkbqC7c+gi/4l8LugbCoXwpegnARXe4egctCeyUugX5VBCa+h8y5MFZuhnZBLLvOhIZf34qehhoJrjVegd
eFT2pegopTkThegXXT81S+hq1ydssOgelQ1yP+hEHqtZquge+io9KeiB3YN/hOhvJc80qugaGkGMaOgt8GXmj+hnYMJNXuhnEVIz
auiLVSXoxegbLqf7s+gb2d0Sl+hEwv07wuhq4R8HJegq9Y9kk+hPjascW+h0wpc/g+ka/y9Zl+ltcn7pG+l+Dq6zOOlT9/nK2OmR
s9TL0+mNrVwebumC06UJuukot3V4iOkryn4MI+kYXUlfu+l35jZtyek1BtE1nOkbqPz8a+kxPWbuNukWSBcSpek2cuzFT+mI6fTv
xumagUECS+kbERatzekdUGEWh+l0p3mhveliAIv1z+k2TMKtrOmP6KqGROlhp1vVOOl70v/EJOklfIbsmelsfU8djeljgRLxeul/
aNaFUulyBUN5bOkcC8h2uOkp7VdtaelngMKZ2+k7k85feOlehzXxteki1E3jS+kXPtUSaukmHLb9k+mNOEkTT+l/UqwkmOleRqSz
O+k/dKXg7emL9PiKcukgEgCCz+kbLYPOrultNsj4gukeoqPGO+kcF8rOX+l9lPg4demJqXIJ4umA+rU7UukczjHUbukmjkDscOkZ
ecHRveldCJ8USukXsnlaTOmEYziHruoviw4E0+pI6jWvWupo9TnBmOpCCzozteqDRsGbn+qROs0i0upuIGbMYepl8ZTppuqED8vO
wuot1P0sherIGtMPsOo9EDCjkuovqQDyVeoZPd8NqOqHU05GxuondM84Xeow9BFRv+pa3maMiepmRFCep+prxOg8VOokLL42yOok
JWIHQOos1YRHt+pfnPvDrOp+Hc+sMuojrMcHz+ocUxZivOr/rtSuyuooW0X3deoXytN1y+p5RfRyUeojKLmkmeqRxRZkoOoqw6k0
Y+ogo4NcMeqMTX3qJupSCqMC5up+WEKsduoV6b1y7epAvyNhx+odNUUzeeoWIk+Mo+pcduOpvuod0J+PJuogXLghWupZMpAJN+ol
XbggWupYXwyyvuopFgK8weo5DBMSNOokunD0POppkIU04uqMhkEVHuoeDlMxa+o1zjMAaepjA0K1IuqOEEBncustupnXi+shCClx
ouscrFaCP+uGltNSm+smofEveuttEbQBo+t13DtReOsb3rhpj+uJoEN41+udEY3BaOs+/0ZiO+tiXtAdfOuY3Ss71Os/G4H2EuuH
VJiiLusc13Ryr+tpZdxvousZgXVLuetI9MPhxeuRw+amuesttokBnutkFv6l4OsiZWdwa+sZMUNwkes7UDI/S+s57JnlDesaxkCd
Wut7xNayoesXmupC6Os8TDAlQOsV9lELmeuNAkhIv+uGho9LFetrrKXxueuOTEGYJ+t1NTlUsOsyc1KnP+tSRDi4Wesdga+RXuss
3mW2DOsZ/1c5TOsV1d6/NutrUsSm0+slTHDlfusZgNIpaes1A1UpQesXUZJuc+uO7VOq++uOOiOVyOtqaN7OvusuttVex+tse8qt
YusnkEpuT+sXVzaKOeuIRFMhSesaDcb0PusZpFiQIutuCQaRJusk1ztbeOsfE9LWwOw6rqNeguxCLlDop+wplreVQOxZ2Cj2j+wZ
E+kYq+wiwHWPt+wxJfHv6Ow6sgY/zewb9ghMmOxBOUY7fuwYkToPseyB8GWljex9pXLGoOwkp+kNpewXkioE1+yQMLfyuex3PQWo
meyLMvndh+xxb8F4q+xAGnGwiexerUGsFexQI1SLTuw7EWnHPuwb7jnEfuxg4ZcMWexvbKqVT+wphCJwfuxEhtx7juxNunkUZew7
YFpeNOwx5zGLluwqJDKPy+xp8mhFwexI8XAHXuyN/7rg4Oxn4Oyw1OwsIszOj+wd1WTqM+wbaKMqKewbuSm3TuwZvOnobOw4Mz7c
IOwZUySinex1F4P5lOwmQuhCc+xrJ06sS+wX6f5nm+yNek9cN+xmYVW9XuxqEErs4ewa0OJtHOyKTMQLSeyIrvm5kex77+s1wOyN
AcrcaewpfF6uPewU0B+RrewhUk3pluyLDNaqK+x7Xal9e+wpJTq38Ow/c7N9IOwbxjZteewezginFex+T3EWK+xvFTTbmuwukgDo
e+wZyp2nW+00UDaG8+15Sv3oju2Sskgoc+2d2k7/nO2L35kaiO0qd9aLnO1mtCX+zu0jBfYEve0nLC+Kje0nlHzHIu1S/bkoQe0d
G1Rpgu0aNXs/K+1mWapSHu1rKRBvYe0jeMC3nu1bR96VQe02ycGEnO0siBS/Q+0ejfUx0e1ju+vD2O0j6icG2u2SNb5upO1td8Q1
uO0kRuddg+1mVee4ve2Ok2lKdO0k7awQVu1sGqs8me1iMkr5a+2GjkkN4O0XIBWGme1cjGo0uu09uPKtu+1g3f6QC+1eHciJSe0m
Hczy7O0zcnJC3e1yu62IPO0amI9CR+1y8I39Uu1g38XbZe0i51cMPe0YnoZyRe0we3Rtze18P10AOe0VF2PiQO2T1LhrXe1mqyVA
kO0fiIhel+187MMUqe0uP7nOou0hPn6+We2J5kD/m+0bPdTp0e0ZsdvSQO1jWc1Ug+0d4O39RO1dmVKwRe1qNnMTL+4chRoVUO4n
t0xYOu51f8ZrcO5c6E40tO5pLdERce5qkL1ENu5NlEuEj+6AIDe1ee47Ot0xIe4dMlqhiu5exe56Ye5o2dwEKu5BwiAwK+42G1UT
P+52a6bcju4y1czu0O5jOPbJTu4z+NPpju5DVnzbJ+4fQqFyRe5kf9XKtO4ZpnoYQ+4gI3yhKO5rZ+GbEu4/2MpwKu58MVmUpu49
gVaLku4iYqbQcu4cHSktr+4lHY50xu4eFTo+LO5hd9o6Zu4chUs7L+4fFA5Xhe4mDgAzNe5siFEQeu48sD0QUu4Q8hUdhO4xnGgR
0e6MaM88nO5jbFNtr+6OAkmpPe48aLC9gu4mD3ewJ+4tbHuTU+6L1aCgw+5GS5NATO4hcaZat+6QY4Is7u42+IN+bO5ncqb8V+55
eA3wdO47NG1pIe4vDpmafO5lkITnpO4nEWiU5u5lT+Taie4m977kuO5yRfeMjO58zQZ7v+6OqCOQx+4cNITBH+4t6GHz3u6J1BWX
QO6G9l+sPO4xfc+6s+4a5F4Kvu5hbYr6Nu4dVqV9gu8w/f3HOO8X8GEyn+9hXEMRaO93k1xoNO8ZnZ4Xae85OXH70O82sjzZpO8Y
54BvQ+86qaKi3+9DFsaQR+8niX9kZ+8gNc6dge9wAlpONu8XU4yFcO9sqvecjO8pDePKYu9vVhuTs++G6QzlrO8xltzUgO9nzUVY
bu93DLMjjO+LdgxLzu9M0QIlde+NutxXZu+Qz6TPle+RT1n8S+8VIyxap+8ZpB/feu8nIyCAnu8lo5Ssfe9qVs8Ske9SpucxbO9M
AgQ2tu87OvQxju8+Hi/Ceu8mpAVhXu8pt1NlZ+950BdGq+9ZSOFSMu9y1djfse9KM1ciQe8WrhKh5O8gtv5SZe8ZA2DSK+86fT7l
Ne9hp4GZFO94RwVZv+8kSFNCte+MEQT+Vu9jkBy55+9bJwkRce9Bi+Ns3O8e8ErWNu+QQ6HJJO9eoUpbH++AVNGmv+9eJ3Doe+8e
HnrOJO8/u1pDQO8WzyT82++rtucH5+9nvsnxNe9g39HEh+8hLaPaRO9EsDfdlu+Kp3ilgu+I6IMxYO8csHKCwe81N3slK+87TNiN
oe9kTFzCG+8iLMyfNe9Clx3cke8vufH50O+I7c5tpe8ave7KDfB2l59ZKvBv0Dp1E/Bt3tq76vAnrDRPkPAoBC5WzPAkY0thovBf
ct+pk/Br/xlKx/Bhk7BDKPB0tvGh2vAm6Yu1svAe4400jfBG+/gRbfBSV5VMXPAcFkVmgPBwkpeR4vCNXA35ivAyX6jp2PAlBXxg
4vBhSk/EufB1ENjtqPAscqG7aPCN7WIx1/BGiku6Q/AujTl9u/AZ1NMrt/CRQ1OdPfAYJcD5VPCaCkDJgPAjVbr1N/BmNeqs2vCI
nfnSavAuWVW5KfCaZF47UfBZb+EoUvBq7EI6m/A8NVe1O/AUGFQhbPBHU0UdL/BpSC3d8vBGpRmYz/A0jxlNXvBH6k2+1PBp2Dbr
0/AbrVyZRvAgiT8t1fAigwYZe/BDhy1VjvAbo2EDj/Abr0fscvCJZpI2MvAcGfG/YvA8NixYqfA2RQwzRfArRU/haPAezXeHJPAc
+jBedPCTOJmuKPAzhUSUb/BznoABvfAyuzk5bPAUgCCayvAeL0UO0/CK/nyQUfCFWoi0ivE17EVjkPEsq8RKQfEX9WtxPPFjmDGO
fPEy0q77r/GOKCh2fvEcthyVMvE6ZbNlh/EhP0vNd/GT0UcNmfEmQvJoufEYnAWGqvExyJBYcfFhHckkY/GA10hXxfFsHHNmJPEc
m7v41/FGyhZu7PFfauVcwvFhL6kCg/FkAyAxfPEiuDbhJfGMt1sPLfEZ08iURvFSGXp/TPFix1+klfErxY1vY/FlaOFBt/FvF0jF
U/EZNmD0rfFcSFZrUfGiCJ5XNfFiMQjpYPE1DchhuPEsDMlXrvEnrGrFTPEzK8xJrvE3/EB0dvEcz8BedPE5rCZIZ/EZhF+Rp/Fj
vmJcQvEZ6znf0fEh9FxHP/Er6U/KifEvcf04ZvEcaVUBSPE4YYWkpPEgIvsDuPFlDYrb3PEzOgmyN/E3sA4SqfGA2nYmQ/EjpdVL
3PGO4RdYnvE8gMyziPE2obQwd/FqKFM3j/EiGp69WvFeNWPNdvFwrigpXvEm75YwvvGE+IweQvFnJvbK3/F1UyM9J/FGRVyGWvEf
vEPadPEWn1CjgvEv1bl1PPEaPCl9pPEvaXQmY/E+ONVVLPEi4k9qnvE86TsdefExnC7xJfFgocChnfEbIU4pSPEjldzeavEZ+jBR
c/GFK7RMRfIk0SicSvIiI8xns/Ia5aenSvJhvucXX/JidBier/IhgLx3MvItCm5UdPI1VAI/TvI7YfNOZPJeYWM7N/IdfBICnfJY
Za0Rb/J+BMho6fJhT7ALnfJ0PZSzNPIcZoDTY/IWyFf6mPJAkKVoPfKYmi6OlfIvoOIWSPI8LyvmffIZlUgDSvIc8ewH0fJBqEju
vfJEQaFxzfJgiOyn+vIgKB7VJvIonGqDkfIfRcRgmfJ1dEnmnvIi1xd7VPIhCa8HEPKBj0bRp/IhFz7Hk/IX9HsHPPIw60VbSvJh
uKYcjvJgr2LPMPJhHlhmJvIl268cdfKVg9iHufKRzC673PJV1XwnnvJhvHA39fI47n3mzvJ35qZEufJb/yBWdfItYBI3UvJltH3O
PvIa6lBslvIlWmw1IvJg5kb4UfJvzLWvr/IjR3reKPIcIf0+avJ8usptk/JCTxAMw/JjWsYTUfIa0spcpfJzjEhwa/IgeS+on/Iw
ia4y4vJrN2qrxvIm7wu+nvIhO23xNvIxM3RjLvIpx6JWqfIl/JYoxvKRxGJNvfIZZyF8d/OLRp/MXPN8rI+6bfOHLxtkg/N2D9nu
ZPOAaejRoPN9vhYX7vM15NRZkPMioRUW3PMhHDmFbvMatOt72fOCNll8F/MixOvlfvMx+l0offMkBD22TvMfTn83W/NaaAKzZvOF
bCo0yPM6Wl71evMc4BqoD/NhmjPI0PMxHmcNufMvD+X0tPMYOzw3V/M+zYhr9vMjhbGXz/Nnbcx2A/N5K2OJ0PONP0+vUvNpdmCf
NfMaR7Y7NPM+UcrYrvNE6BES6PNhcu9tGfNJoDIeK/MtHkpSX/MXMD8mNfMyD86QkPMt/gFGC/NmnS/LrPNi+xjpqPMj8uSfxfMn
ATcWnfMoAuabRfNrFrDQJPM1oBpdqvMzN04dWvNhf2mCovMwwoNzxfOPm8PJovOJozK+vfMj/1aUnvNJVi0Ri/M32RympvMnZUjp
avMmgFyjX/NO6N/mn/OBwjWhGvNjJBxwNfMylivVh/McFK06ZPMmDfRADvMZeCQgxvMdLtLraPNslEG8ZPORExjNyPNfP4hqwPPI
ntXCTvMssmyVbfM39m+JJPOgZTJGOPNhGiahwfQ56vYuwvSBc4RsTfQd5AwF4vQgyrnxV/SLzVKTpPSKsdm5h/RhiDF+gfQaAk1V
RvQluj29PfRmhtg1o/RfExmPw/QiEV9EPPQyz/yZUvRgdtLpkPRENGPMR/RvkgdUuPRbexm8gPSRrXPLjvQjip+yT/QkSlUPg/Rd
7szAHvRcEnMLJPQb11grGvQdY2dcLfQtBa9pOfQe54cbJvQs1eA1SfQ6NdRkR/QegOv02fSFzOEEYvQi4nxssPRQGX6Di/QjJn22
3vR3/1msXfSH7/7Ij/QsMbLfrPRVqKcmkvQjFWNSFfQjBUPxlvQaau/+LfRLe48XJPQ5llN4XPRRZcTeS/QaaHi3kvRwo9fBTPRZ
wedBiPSRPEe2uPQdlU1JVPQY+Y0/k/R6sj5QdfQVrjthhfQlo7ByRPQya3xbi/SFNZgvjvRnXEX3dfQbco10Y/RZt4GJOvQgYCi4
iPQb3VKhx/QhXh7+mPQbKLhslPROqzQfi/RzFcVNgPRBYzvCffQVbVvwnPR2B/VxxfQb/zi6g/Q7gu4SdfQe81QHQvUXh/z+x/Ue
Dm+/SfUwFVhE4fVkmNPwL/UtEeOVavWN/dBnvPUlIdbmIPVzZF7cIPU6Py4hQfVo/sKJYvUiBZqMXPVgcC4On/Ua6e3xbfVs2Fan
YvUnd/l0rfUaRLQGrfU0vEhC0fVhQkT/y/U8tyA3dfVgMwovcPWJL9+HR/V68KLihvVoPYD8hPUix7cCj/WNJenDmPU4aDSgg/WP
Z8rxSvUYHjO2kPUuHmTwDPU8FnNuq/UeOjuuJPVlAROPXPU3DSQ2nvUcKO1nsfVtKAxYKPVZLs3GdPUnqSsfhPVAd01bhPVzwnq7
t/UjgEG4tvUwMB+ttvU6ZznNXPVaWcpPQ/VimA93m/U4jIXa0vUua0EHevUZOFHyq/VkxEJz3fV8xRWDVfVZOVuZmfWM+WIWlfV6
iTthfvUWHblIpPUl71UE6fWClEOgcvV0FshT6/Ul+LsTxfVuBzkIsPUXUoTCLfUbc8NXMPUdBI+TZvVit6RjR/UbDchhuPUvOENQ
1fV9ksq+mPVQM0LO0/VqdE7ZNfUdn1fUdPVc2FQsnPUfULzUQvX/5RllKvU4+fyTZvWM7js2ovUcTLAmPvU+X0+EkPUoSxuyfvZj
jC68YvYg9+ya1vZw1Mrsx/YW9VwMwfZiWlCPxvY8CWjDk/aOubQomvaBjO5tiPYfMqdsZPZZEqSzrvYePIr1LvYgxZ1qJvYzdpIz
LPYf36n/XPYgFRMJePaJFIGbHvYhUAmU2/ZByXf1OfYr81JST/ZDkeSCYvZvMKDREvaE4TFEi/YxTCoxxPYcCU9WWPaKCNrt8/Zk
+S6JpPYfh8U0ffZgduOVZvYarQQm2PYiLEytG/ZDDAYSnfZo1YqC3vZ4DZtnOfYlah5rWPYifUTdHPZhtuzQT/YvcfZ1M/aFjd20
8vZt36k9vfaRQ68sSPZJaKx1WvaQ3El/1PZLIeVvp/YkW/ctjvYc6QPci/Z99jUmOvY77c1oP/Z8snlpI/Ya1+x4yPYqCE8gUvYX
zbk8HPYemdupkvYmObExy/YdtsYBjfY4cahQffYf61bs8PYfH2s2rfZMLFIbSfYZ1TLrj/YxAVC4SPYY5mXAsfaJJcZ9yvZp3MOA
afaHa5z8vvYjh8gyYPaOc0gLN/Z5gMmFnvYcYSu4f/ZAF0kHG/Yba0WFOPY4I6Z/F/YYTkMfjvYor5+9NPYpwQcaI/ZA9dPKcPY3
pdZEs/ZZq6z4evaD18UcUfYtMLkgrvZH2nnKgfZeYjCZk/Yy/Ny7x/Yao7S/nfZg1tH8vPYdQino5PYoYgs4PvZbpssAzPYg4yzC
pfc1cXKUK/cu/Rt/sfePcMvMevchtbnMtPch8U6FUvcXiDV0cfdU7EhqavcccjqTmfcbANT8GPcw4KnJXfceJGMlHvc5aWWvwPdi
oGbAsvdTEB3qN/dEzctTevdtpeLgWPeD8GUERvddOe7rM/dG/KPhgPdzQ5osm/cwzcB3Xfc/Bnixf/cgB+Uv3/cbbhQduvd6sMai
r/cb/a/cgPeF/phRkvc577YPs/c0j9UEmfeLWa98Svcb0gio6vcdVAi+zvci2K7Yr/eKTBFLavd1VjAH8/dwCatAr/dHA/SDSPeE
b3beTPcjjN5UHvdtTQKtWPd99i521veHtKqTXPcbZdZI2Pdx0Oy+b/caJTg16fcacwtTefdrgzxiq/c83FA7TPcbOIYSr/dkDtH9
qfdEL0ZwTPeBYeDLwfcU9YYwWfc1G6iXafcvo8NXivdpSdxRkPclLWUyd/dKJzIfzPc2tLpxgPcwJ1sGZPcehwg3lveLhvs1oPeF
EL9m5vc1Q6dkNfci5EVddPd+e+2zWPcbHnfaV/cmRA8wRfdlR1QuTPduiizLaPgYQ0goqfiEnV4FBvg0QjcGjvgxtmEEqvhbJhZd
gPgrFa2/c/gpvaPTKfga1KBtUfgahxnqfvg0eVzcM/gYkJLWhPhwGlrsQ/gYKqWTS/gYfBnYcPg3PHMyZ/gp73+xL/gd5G1Uk/iQ
/H27LfiSGKrbtfg2fPWTgfhi4ShsofgeH/c8g/hcsJoDdviGg2WPNvgcSwVxR/iKWgeznvhtwMaFifg3Bc7RoPghTYVDSPgeJzu4
2fiVoY7INPgZ3Q2lfPhaI8QjofiT8EyBf/gzs8jud/h8pUh+1PgkDjJrkfgaSpw5PvhpwYW6ovgmz6tW4Pgf5gaOsvhbFEzgb/gh
V7f8cPg9XJNoZviPwB83Xvgw60lYfvgswF+nrvgrB0kb8fhBb644Q/gogPZEdfg0p4jH3viNfB0ov/hafc//XfiD/zYijPg1xGCf
ovgfmDycUfhdpNF6efg7OwdnxviSiwpwqfhooSvCi/g3t/O1z/huT+ozS/gmr78xevhvQCipovge5TgROPhA8z0kD/gdU8iZR/hX
BvldxfhkgVyPD/gbN4I4XvglYseeQviPUWW2jPhH0a3k1PiJk87OfvgfZuWmAfgyPGihEvhbpXDok/iUmVA3mPhsAtWEufgbvyxA
dvhexk3DafgmxKa7QPiHv0n/DvgknLR7RPgrPiSw7vguhRWRYviOsMI5RfgXDNshxviLelTfTPgW8Au7nvge2Dsmjvj/JsWXO/hY
DiZtxPgbskzWWPhiil9ikPmGcZM+OPl8dnTEfPlgghxln/krAV10O/kW8Oamm/k018RLFfkkZDBllvkxBPBN8Pkn5o8O1fkhLcMl
Qflg6VuD3PkuXS2lJ/lr3j3gxvkkB8nsQfkpRTl3uvkp9QlTHflp4JESy/kpci5Ex/kwntG/a/k/vlSLw/mFH/W+nflKj4Ou6vkk
XUEfX/km6qnGnPmOyJaScvk33aSzsPmCJHGIR/nI1DoSPflIBcZ8q/kc6ck3u/lmp3WKwPmGNGNmc/kd8WFYc/liVjtASfl0DVx5
JvllDD45mfk0/6pgaPlAP3zhO/lzFYiBV/l94t1kSPkcXaIkMflrxF2PPvkvsJ+eb/mHEkPVkfkh/lxXNPkZ3WQAGvloWDR8FfmI
dqzQ6/kbV16DRvkmQCEQpPkgQ60Lh/mF+t5nwPlpvOmJCvldmyl8ePkb4TGma/lmGNTqK/knG4rBQvmS1EaktvnIYb8Lpfk3fSPA
vvkdARpDj/kbQYZYcvkf2bM+ivkpztyXUPlt79eufvmA7jS0ePkZp2XkF/mMb0rqXPk3au/Y5PlzTcLVJ/lGeoUTovk7aC4onvkd
v6dZyvkeSmHdxPk+HN+0r/mKCJbOWPl7zEEYYPkhmgkRXvl4iR5rTfl3CvCKSPlgGTGb9vlYF8bjavmoBK5gM/mTSu70Efk0U/xh
mvkhgJ7atPllwsvnU/kkYTRg2vmHgyPQfvlpbkyXlvllv+Qbe/mFWioAsvkeebH4Qvk1kOTZbfkzMoe+nfphLHP7k/pcLopItvo1
021+qfoiUbPuR/phmp4s1Pp//VUjRfoZiGUDWvp9c0OVY/oX+3E2I/oX08IiYfqIX65iuPo5IKbnZ/oYbwtvrfofmMHGs/pvjUEK
RPoiaiDjGfoZJrWkUPqPu6wxUPocr9IXavo9dHwDbfpAgnFELPo91YElRfocTCBOw/pZRtCzWfpt54VGK/pIAZtfP/ocsjjPbPpf
5AMxHfoeWDP7Z/pJI8K8hPpyUcbaXfqdGv5JfPpfTrH2Gvp182ZmQvpjE6blY/otSNUrrPoetd9bcvqGotc+pvp/JTVzmPp6LXOp
mvpu2TBF9/oavBDES/pkDRPrN/qOJ4XjK/qC
`;

const RAD = Math.PI / 180;
const LEVEYS = 60.45 * RAD, PITUUS = 22.27;
const SIN_LEVEYS = Math.sin(LEVEYS), COS_LEVEYS = Math.cos(LEVEYS);

function tahtiaika(paiva) {
  // Greenwichin keskimääräinen tähtiaika (Meeus, Astronomical Algorithms, luku 12).
  const d = paiva.getTime() / 86400000 - 10957.5, t = d / 36525;
  return ((280.46061837 + 360.98564736629 * d + .000387933 * t * t - t * t * t / 38710000 + PITUUS) % 360) * RAD;
}

export function teeTahdet(u) {
  const tavut = Uint8Array.from(atob(LUETTELO), merkki => merkki.charCodeAt(0));
  const data = new DataView(tavut.buffer), maara = tavut.length / 6;
  const ekvaattori = new Float64Array(maara * 3);
  const paikat = new Float32Array(maara * 3), valot = new Float32Array(maara * 2);
  for (let i = 0; i < maara; i++) {
    const j = i * 6;
    const a = data.getUint16(j, true) * 2 * Math.PI / 65536;
    const d = (data.getUint16(j + 2, true) * 180 / 65535 - 90) * RAD;
    ekvaattori.set([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], i * 3);
    const v = tavut[j + 4] * .03 - 2, bv = tavut[j + 5];
    valot.set([v, bv === 255 ? .6 : bv * .015 - .5], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  const suunnat = new THREE.BufferAttribute(paikat, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', suunnat);
  geo.setAttribute('aValo', new THREE.BufferAttribute(valot, 2));
  const aine = new THREE.ShaderMaterial({
    uniforms: { uA: u.uA, uYo: { value: 0 }, uPikselisuhde: { value: 1 } },
    transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: `
      uniform float uPikselisuhde;
      attribute vec2 aValo;
      varying vec3 vSuunta;
      varying vec2 vValo;
      void main() {
        vSuunta = position; vValo = aValo;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = p.xyww;
        float kirkkaus = pow(10., -.13 * (aValo.x + .3));   // tähtikuvioiden kirkkaat tähdet erottuvat himmeistä
        gl_PointSize = uPikselisuhde * (2.3 + 5.4 * pow(min(kirkkaus, 1.3), 1.4));
      }`,
    fragmentShader: `
      uniform float uA, uYo;
      varying vec3 vSuunta;
      varying vec2 vValo;
      // Sama pilvikenttä kuin taivas.js:ssä, jotta pilvet ja tähdet liikkuvat yhdessä.
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f5(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + vec2(7.1, 3.7); a *= .5; } return s; }
      void main() {
        vec3 d = normalize(vSuunta);
        if (d.y <= .026) discard;
        vec2 p = gl_PointCoord * 2. - 1.;
        float r2 = dot(p, p);
        if (r2 >= 1.) discard;
        vec2 q = d.xz / (d.y + .13) * 1.15 + uA * .004;
        float k = smoothstep(.55, .85, f5(q) + .18 * f5(q * 3.1));
        float nakyvyys = 1. - smoothstep(.42, .76, k * smoothstep(.015, .2, d.y));
        float horisontti = smoothstep(.026, .22, d.y);
        float kirkkaus = 1.5 * pow(10., -.13 * (vValo.x + .3));
        float peitto = min(1., kirkkaus) * exp(-1.6 * r2) * (1. - smoothstep(.45, 1., r2));
        vec3 vari = mix(vec3(.98, .98, 1.), vec3(.56, .71, 1.), .68 * (1. - smoothstep(-.4, .45, vValo.y)));
        vari = mix(vari, vec3(1., .64, .37), .65 * smoothstep(.55, 1.9, vValo.y));
        gl_FragColor = vec4(vari, peitto * nakyvyys * horisontti * uYo);
        #include <colorspace_fragment>
      }`,
  });
  const pisteet = new THREE.Points(geo, aine);
  pisteet.frustumCulled = false;
  pisteet.renderOrder = -9; // taivaan jälkeen, ennen maiseman läpinäkyviä osia
  pisteet.visible = false;
  pisteet.onBeforeRender = renderer => { aine.uniforms.uPikselisuhde.value = renderer.getPixelRatio(); };

  function aseta(paiva) {
    const theta = tahtiaika(paiva), c = Math.cos(theta), s = Math.sin(theta);
    for (let i = 0; i < ekvaattori.length; i += 3) {
      const x = ekvaattori[i], y = ekvaattori[i + 1], z = ekvaattori[i + 2];
      const meridiaani = c * x + s * y;
      paikat[i] = c * y - s * x; // itään
      paikat[i + 1] = COS_LEVEYS * meridiaani + SIN_LEVEYS * z;
      paikat[i + 2] = SIN_LEVEYS * meridiaani - COS_LEVEYS * z; // etelään
    }
    suunnat.needsUpdate = true;
  }
  function nayta(yo) {
    aine.uniforms.uYo.value = THREE.MathUtils.smoothstep(yo, .5, 1);
    pisteet.visible = yo > .5;
  }
  aseta(new Date());
  return { pisteet, aseta, nayta };
}
