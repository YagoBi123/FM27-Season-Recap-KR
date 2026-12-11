using System;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    // v4 looks: "club" (the club's colours, default), "classic" (navy and gold) and "paper" (a light
    // newspaper). The page carries all three; the 🎨 button (remembered in the browser) or
    // [Panel] Theme picks one.
    internal sealed partial class HtmlRenderer
    {
        // Pictures of the main tabs (one per tab group; the same set as the game panel), drawn in the text colour.
        private const int TabIconCount = 11;
        private const string TabIconStyles = ".ti { display:inline-block; width:18px; height:18px; flex:none; background:currentColor; opacity:.8; -webkit-mask:var(--m) center / contain no-repeat; mask:var(--m) center / contain no-repeat; }\n.ti-0 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAACVUlEQVR42u2Yv4vVQBDHv5uX86GCInci2IhoJ1hZXG9lodiK/hNeaWctaG0hCIIWVvZi+663ukI8LRQERQ4bNcnHZgbn4vudfXdPeANLNpud3c/OzGYnSYCWWQotueQGTLnHLDKPhaRGUm/ZAEsDOyXpvKTa2pYCsJRUSboo6Y2kbUlXra07JNCllHbdBD7wV34Ct+xZD0jzzjEvWALWrH7NgAAqoAYau9/qCjkvXM/qdw2qMTCXBvht9cdBt7dowCLUHwaYhuFS2fUVcHIeyFngfOATwPMAMArOxS25DVxoxW42QB9wHRjYhL+YXhzyM3DZxlrLBegDXQLetSacRdzde8DNsPDUBdAtdx340gHOpQ5jbIW4TrMCxp16O6y+orvETXU/zFdMC1iEzvfCymvySXwNvQhhVEwCTOH6bIadOq845AA43WL4BzBZOQu8zujSaSF3gCttd6eQUSdLl9YlnZP0w9o2JT21bCVX9lNbSvZA0hNr60v6LuljYNmXbTjpVysuGwtIlH2uT5J2xjwfmg4lKz1b6dEFZvRHzCueshHhRgF6p2RubaawRh3dEurFhLAgzNGMSjZzfIeUizJxmSHQB5IehZBQqN+QdCf0PVBAd+d7SS9H9DljgByGBWOglyHQ43fK8cN0cbSkg1WhvZpig63+LKwAV4AHsYv9KGta77M6HIeTdL1vW5ccgKWdAu2TwO+PjdHtT9DtdwH01X2zH0LtfNCPr7ftFCnUd023fdT5/e4Q3f0H/bL/Ai4zbCbGWCC1Ym8W3f/Dgqv3YFf5A+K4yJy6lChqAAAAAElFTkSuQmCC); }\n.ti-1 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAADO0lEQVR42s2Yu2sVQRjFf7s3UaMpJIL4QCUmWgcsFEEQREO0sbezEkTIf6Cl+AeINqIWFrYRtdHGKoIhhU/ER7SJ+CA+UEju7rH5BsZh92b2YXRguHPvnf3m7Nlz5vt2Ekn8z62vpTiJ1wHk9X8KMDVQWQmYjn1mKw0wMXBu4bXAMLDRvn8DXgELAcN55ZUkVe2pNx6TdFnSnKRcf7Z5STclHfbmd6quVxfcoKSLkpYCUJn1sE1JGq4Dsg64UUmztnBuIPMCBnNJXeuS9EHSeFWQSeQ24zS0DpgBRoEloD9UjDffb13T+yKwB3hsGs5jXBjr1hy4VAIuN8P4ZsgCM3aBVcANYKDkRmqZxD2OA/aoinTn2jdJX0r+86+dtJh9bWjQAbzlaS4E8FLSCUmbJQ1JOiLpfgHIzGLMSRqQlFivDdAZY4uk74EZ3GJPJW0quXbK5nYLbupQjGHSCHMAjAGDpq1QN6eBedOX02C/zT0JfDUNy9MrwP4YHcYC3Bm4NLdrXwMPbLzo5d8lM8ZH4F5JFhmJdWdUwin5fcHcqR7xPy0ToxWAv0qYHQE2WJyiWLnte0Vr/WwDoLvrWRunHsAMWA9M2ji1x9pnGuwCxw1gXrDWTBvFgtsGBiS9MddmXipz4zMF147bvpgFaTCXtChpV0HxUSvVuSxwDjjrpS2f5QSYBm6bHA4CR4P/XV3YsXnHbNyzVowB6IIPAS/sM9we8hK5KJjnAO4FHsYATCMdnAKfgVMlW4YrXrvWsx7gzseCq1qwurx5pSA7LNecDh9Z5ugsl+Kqlls+21vtUa8OXpR6NcfeBHA3mr0K+6Cvs/fA1eCdJAbcdFVwsSYJb0jADuBJZF3nAB4z91YCmFbMPLkt8NZYTJZZzGfvTgXWazPos7gdeAqs6aHFRuzVYdBncQ641oOVxuzVZTCWxcbs1WXQd/RciaNd8dCIvSYMhiw+C/bFVthrwmAvFlvRXhsM+ixuA54bizKARw1gpwnAJgz6jn7nsZi2xV7d062i18tE0g5JP6w4mKh7mtWkWIgpaq8D+4DdsWcvK3UE7N6XLwCbo89dVsAkf72lLcdL2o7Z1zLAVk72/fYbae1wAsnUSggAAAAASUVORK5CYII=); }\n.ti-2 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAE2ElEQVR42s2Y24tXVRTHP+f8fjrhjKbdEJnILkJmWlEZ1ktiQxFIGV2Uisj+Au2lNOiCQfjQSyHUqxAkdmPKcqAeKiTrxahousyUlSXRBZO5/87v28vasNruc+b8Zhxsw2b/zv6ds9Z3r7X2Xt+1M0n8n1vzNMnJXA+tbaPOBMAMyG1sGYgyIA0HuGOw2Qxc3ACKaG4p0AsssucJYAj4E5iKvu0IaCcAc+e2HLgFuAO4CbgM6I7eHwF+Aw4DB4B+4GTFItNNUp3ecL+3Svpcp7Z21ON2VNJOSYtMTrOO7jrggqCVkj5wCqcSICatp+ZD+0ZSX2LhyT6di5u2Ce4BXgYWA+PAWfb/D8BB4GOLueMWX2eb228E+oA1Lja77PcTwLNOR8cuDpbb7FY/YeOgpIclLajhgUzS7ZI+tG8LZ/1d07l7upi7ywS1TLAkvSBpYbSQpn2Tu95IKN7u3B0W+3SVu1PgchtXSPrHrXhS0v0JC+c1YqlhlkTSOkm/2kYKIDeWgSwD2HQuGbdxi/0/zynLSkCU9Xk2rpE0agtvSTou6QJn/VKAwSoPReD22Pz8KLYySbslrU/ImA7k1hIdzSqAmb3wtbmgkDQkqcdWliVC4RNTsFvSEvdfXmMDvu2OrBFJvZFsUhujLzq7HiyxTBAy4A7mYUkPRECyipi80sCFXf1YrCu1qpdcZvhJUpdzZwrg+5GrJOl1O9ip2KFh7oDT91lswdwdiYUdmuscY3nHDtdGjQTftFxdAJuAT4EngR6ba1gOjynafjd3OXChyclwH2QGYAlwifvgow45Xe6IQA/wlAG9zebajuIFVnPY0bUepz+PAQJcZKlIJuC7GZLOYPEWsBJ4F3gFWO7SWpD5C/CHw7DCY4oBLnYrLCy3zoZlB7e3gS1mzR1mqdBORADPi13yn9Q8B2VF5njk+cDVwPyoPCBRKiQBjrvYyM2is2mFs+QXwK3AvcBfzhgLgIXueSwFMKAetl0bgn1FFAJ1W3BrAxgFHgfWAgM25wusZdYDwEHvzdw9ZMDfRtNDu75DgGFj5NbfBG4AnjPvhB0uB/IqJ38COJoCGHbeuG370Da6GMo6cOcgcLedh1/aXJaoQwTc6arEYeB7H7d5QlG/jVPAKmCDvZxXWK2wwJ8Cnjd3vuYs2Yo2YCjAllnhFYC/50LjFEYd0lm38bXC0s8hm2+UpLpAyw5Kum6a9Ban1T0u77ckraoiC/7DnVF+3R5RJb+gfZK21SAIsY6bI9L6VmphKbqVW2k4ZAJCpba2hBN2Rd/WqXPOlfSzeWlS0pikK1IyquqR9a52aEs6Juka905e052epWPM+ZDJHrNxWyeU3690R1TgjEh6JALWdGQ2i6zZiJRukPRjBG5fVclQxx27XCAHYvqGpGtr3kog6WJJLzq+OO7kNKvqmbq3Cs8khBeS+s2iqyWd45R0W1W4WdJeSSfcIkP5+qrbUNnpuPrYZIEd2G8rut743Qr6QXuvFd3bBFo/KunR6CSY1d2MD96l5qqTkfKi5DLJzxeS9lvJSaIIm9HdTNm94HLgPssCqyN+51vL0t4AsBc40un1W6cXmCFneuG9xnoutZIhUKavgGPAtxXsaU5uWHE5tqhJcj2znvMr4BTYLMF25GqbM3rL32YO27/mhW451K1KFAAAAABJRU5ErkJggg==); }\n.ti-3 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAADsElEQVR42s2Yz6tVVRTHP3u/23tqaFpkEqWSoZJQlIrUPIiMIElw4B/QD4RMFCtnQc0Co1BSdGKDcGAhQTVwJDSIfoAONPwBPhKrN0h7PH3e+85q4HfLcnffe+ece062YbP3vmfftb5n7bW+a+0TzIz/c+uU3BeBoYZ1F8DUoAA7ErIVeF/zQYEmGUeBnZr3qgIMDogB9wFLG7bgEskunCGsDMCgjT2BXKg/F/qtMyCwJGMSmC/ZE86Vity3+oGbC7wD/Ah8o3Xyw9hQvw58CpwCPgIeFbg4HcAocA8DJ4EPgKeAxS0ESGqLgMeA7cAPwLM5yNyCI8BXwDMuwi6WibYaLQKjbv0Q8LV83RK26HyxAF4D1gFd4E/gFeBF4IYLmKbaPGAb8Bzws/QvAj6UnpAABmehrXp4D/Am8KWcuQ02N+n9HtgsnzTgJeB+PYvRBcYSYJXWF4HjwHB6kxbbXOA8cEK65gNPJzfwPngvMEfzMR0zLVmvnz9edkyyoF+QjAF/ab5cm4o+gdQ0sJT2nnTzBNaiA3EV+EkWexDYIVItWgIXJPs68DKwQesrwC8JbHSbAT7WfBJ4T0S6tiUrTgErgT3AERkjAvulfwgwzG73qHGf3WpdjWfNbLfmPRu8Jbn7zOyY5jc1njSzEWEJZnaHZUyoXwf2upw7D/gts3QT7ZLoDI3HRTGJ1iwvFhIvBeAt4HNgi8jzdOKlBgGekUH+AL4Avs3qgVuLaSrqvKoYAc4CyxqI7GSINcCvWdD8i9biDNVulIWHZfYT7tkggYFO5ILkd24HRB/OjbOU5D0n9EADfphy7EFXRfdmKkZCyUtTOvLvgOdrlv7J8leA1cB4mUwVKxLrdvfmVuN4o2T87erPWWxuVrYPaXzD8dlUCd4rHM99lsmatVcBiJl1NL6dEe/UNMC6bn3IgQttAfQgXzWzyyUsOG5mu1y2ClX01QHoj+gBM3vXzM7JioXrv5vZJ2b2uPaGquAGAZj70Qp3nGncNM3eSr1Ts0xK6WjYRWgekZPKsVHFb6xD9J0a4Dzj39Q40WfvpKvKZ0qjjQFM4Bbr7lyIrAutQ5ZpVutmOOSKkGtKcRVyTzlfSNG30sxGB6gFJ8zshSp+GSvcHQxYDzySXahshozgn3V1g9tYJadX9cEbOtJQUkno4yLjbQbJiBR1a37VCrJi4wDTMY3WUZLpOleJNip8o05HtBF4omJlnerAMeBwXtY3BZAqgv/rj+j5zS8M+IW1lSO+K+0fYZKAx4NgGKgAAAAASUVORK5CYII=); }\n.ti-4 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAACvklEQVR42u2Yu2sVQRTGv53daCJBUEiZKuCjEbGysLMQhGgjQQQrxdZKQbGxFgSxEayE/AVBBS0stBB8gCA+ELXw1VioaSTk7v5szoTJMLvZvd4rF7kHhr13Z853vj07+52zmwEaZXMaceuHYNann+vHr6tDLglJlRHtYpWNvIuv60Ask1RKmpa0z4hmLTOeSdohadYwkFS08geahgOy4P9x4D2wDGyzuawFhoCnwA/gPDAVzOdN/m2ABRwBHrHerrQI4OcWIt83wBlg0uZrL3QjcvuBhwFwGYwVYM6AXQLDn58EPgIV0LPh7S1wrGsGfbAbEbEQeNWON23tRAKnsOOpyCeF9wCYTmwp1d2SAzVA3iqb+w3sNp9NFsAFhKeC7JUJHH8nAM5GF9ZI8L6BrlJvPuBzYKZm/y3amt4GOD3gcyqLMWAWZK8JNMwkwFfgArAX2AWcBl5EF9Jkq3VZzIJanJtG3ZF02H7nLQXY9TEXr8skfTG9XDGtXHN2tminpIM2mXcQ+0pSLzhXdiAXYsxKmg/ju0DtkXRR0mYL0LVkFlHl6bcRuWS+SMpccGvnJC0E9XJdwfEpH5Cl8DyPPZKOeh4uqJVXJU0GtTJVTwdlKTzfTEjSNUlbJFXOCGWS7kp6KWki2ldI+inpcQDUr3nf15I+GHbPODiL/UnSrbXbnNCuVN09B1xOVISu5qXrNjBfU5+n64Q6LvqHgCXgnenj9QESfGIxloBnwImow1nTwSKSBr9ZK0n3bMx0lB110L2TkpaDPZ/HklUknMuoe/4ePHmDfop/BTzKlLw1aZUX24khvhP5Tr1XlwDX8mqHZRvq63/52jkmOCY4JjgmOCb4D63osLa0mtn7i3i+Wy+HQXCrrS8GkJDtgyTo2/RFSa86vk7WvSd/a9uIZKP+Eb0Y9jfmhjar1T4c+Qz+ARDGTt9i5kiSAAAAAElFTkSuQmCC); }\n.ti-5 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAE7klEQVR42s2YS2xVVRSGv3NuyzMUBKwUETFFoMUXanxEiKioieDIxMjEgToxwQlx4sg4cObQOHJidIATY4xNfEQS8REDIWCLQEWp1QbRApKAPNre+zv5d7I86b333D4STnJyztlnr33+vfZa//rPziRxLR/5LI6dXesANRNA82l4Jy+M0xbOpcBat08rhtpaBFXx/UT4cA7UfKajB9jhtg+BY+5fLXi3+UdLJkleAACwBjgFjAEbgMfd5zgwCIw0GK/iCVebgS0DMPMgS4CngC3AQ8A/wGPAo8AnwNxgM2aAg8AR4CgwAPwBjBZAZQ1BSmp05r7eI2lI/z/e8bvTfr6s5sdZSUck7ZH0qqRFHiOrh6EMwHZJ+/2Bq+Fjz0paIakqacJtJyX1GcSFEoAPS1psgFmrAJP3ug0ggeiXtMXvt7utJumApJXB9iZJmyW9KOltSfskDUsad//k8V22aWsVYJrRkrCMNUlbQ5/Xgzdec9vcBmMukLTD3h2z9z/wu8pkNnkToq0A54GDoX1RoJsNoe/RkJmJJyuBG3PgMvAp8D7Q7rYjjQg9L1mu9oXnRwwiB9a5PdGLfF8JtjXzZi0A7QgT62/EjW0ly9W3vs+AzW5bbi4E+LvAexN1eDQRfK/bq8DJRgCbeTCR84BBANwGXAd0+QrwG3ApAHkB+Nj8+HDwqoBlwGrbjQK/N6wuTWgmBm9fSIguSc9MwolIerNAJVckPReS7n4nhyTtLTBGS0lSjMOvw6zPAHeGPsd9XQXs9tJNuKLMBXaFcdaFlRtstpJ5C7IpJcowMA48MAnARWHMlL1V4MaQ+T3B7uhMyK0Uh/3AFWDIz7f6eskAM+Bn00bFk0ix942fM2BTmPhAM3VT1oO5gQwAP5rDuvx+xCIgM6CXDbjdHvzSy57k2lrb/esJMYlSalkPpuz8yiB7gDl+d9KTSF7YDzxoxXMe+C6McwOw0vd/Op4bqpmyANMM+4BfgKdD0Kf4WwJcdbU4777FCXYD8932q5e9EoTstAEeMoC7w7tDvu4GnnfgDzlmT3hCo7bbFCZ2sMw/SyuSPyWEQiZWTRWZhezNPuNxBdgO7DXJp+PYbPyTCFgIrHfbRXtLwEvAffbu7S5nXcA84K/AgSnxBkv9n5SoJEV92GNNlwRnbmX8pKTOgs1SSfda682XdMp2ZyQta6amJbXsQRzobaES1Jy1n9kbp90+ABxwVk/Y6522GwLO1fkZm9YS4+UrVoJOl7/lXtYuYKvf7QF2FkrciaCOZiwGU6zEDE5i8yPgc1eXbmCjxexdJupU4rJg1+74vDATAFOVyEIlGA8AL/kcBb4PdvMDx20K7fs8gaUWIXWXOm/Rgx1By522lksquSjxK+a+Md93BzF7zP/U65txYVmAqd9Gz7pqGbU4yPlanR2EvDCxs06Qdc3k/lQ2jzoCQXcC7wHbgFscU0kHTvi+auCrrKRT5suK+4eZEgu1IAQuWPeNAU/4vGpV85MVyqC9MwwsAN4KXkpe+6JcYLVO1DtL7hpI0jlJF4P0l6RXPM6cMt/NWtwCTuVujTeN1juWeq2aF9axGw8hcIf5sylJt7L9Vgz86iShssIU1GuuXGvhsNpgRoA3gHfLgpsqQAKtUNiYLB7zTC/XA4etE0uDmw7AyZY+ntTZnGwoTmcTYBngtansV/8HNQfPCY7xqi4AAAAASUVORK5CYII=); }\n.ti-6 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAEK0lEQVR42tWY24tVVRzHP/vsM86QOuaQURo4UNH00ESIXZhuJDTUU1BQ9BBkL0EYRA+R0It/QReCKHqoXsIgqIc0q9GsYOhiTBQ2ZZSSYBgaRaHOOfPtoe+iH6u951xGnGnBj7X3Wnv97re9Ckks59FgmY/lxGBhWLYMylAsJYNFBTQ8jwJNM9lYKgZVAWn9HuADYBiYB8p+GWxY0qaRlOG90eHcQAUMev4LuBmYBsaANlAUPaSZ0pKpCwEKE8CMt4A7gef93Kw4txo433ROAg8C7zR78JtE8CrgOuAa4AKvHQW+BD4FZgOjUZg19rNO4wywFtgJbGp2oY2ktXuBh4FbqtJBQP4e8BzwbhAQm/DEAhocNKwAfgDuA75BUh00PF8k6S39O+Ykzeu/oy2pFd5flrQ64BqQtLYC1nl+3Of2eg1JjTofTJq7zBoZtXZWeP9PYMamxftXh/05O/7nwB3Ar12Y9lHgBuB+W6wE2nWaKyRtkHTYUp3y/JOkRyRtrDh3haQnJB3PznwhaZWkMuCOkNbWVViPhRjcmxHaKWlkAZdIsFHSVHb2Ve+VHc4mpqljMCF4KCPwWvimaSTDwY9WBT+jRsDJDkwWVetV2lsh6Ts7fVvSt5JWeq8MiPZLOmF4PRBv+nm9zd1yUO3rUou1DKaDWyzxGc93Bc1FSb8OEbsrw5G+fSxE/pyksdzHOkEjS8gAt4UKcAzYkyVqQqSmetrK9to+84bzXyqPN/XaAzSyQg6wKTA8FQioQ2eSNwUF8DNwINDZvJiGdd7z+rA2m2m3H9zfh7VLMmUsuqOePwv93/zZavmTln6rkLifkWr4hrB2cjEMpucDwQRbXLLaPZq5MI4Rdz4pmD7r1WWqTPyREcy5Fm/O2/DgR/M1PWLptUm3TknAT3r1waoyMyzpWEiwU94fyErRwZAH94Q82HAeHPI3beOZCft9JeqYaHdkZeqpkIDTN+OSrjeMmfFmYOClDMfWLIn3xWDqLs6TdMiIT1sD27tE2pT0dDgrSR9nFaTsl8F4+NrA3JwJ7ZY0UWOmQUm3S5rOmDsuaTQIX/ZS7uoa1tKOPQm87Ub0tFtygK8cTEfs8JcDt3oGOAUMuVGddGYoHSgt4G5H9/ZAK45WVZDUaXJC0mzW8teNuDct6cqsRUPSNu+/shgN5ppcAzwJPABc3CEx/Ai8ADxjrTeDRp4Ftjk1HQQ+DDkz1e9fgB0pX3bzXxxNMOL/2xuBcec4jHQG2A/scoMR/6VXAruBifC/UjeOhgpWdBvuRY+NZmxsU6e9VdLvNm9rATc5EukWPV5gFunOxFpVqEiNUF3qkI4DbwKXAu8DL1YEyR/W9j8Ez+ENa/LFC50ZDvsyYGGNnOMr4KStIfvxvhAksca3l4pBKhhadlfACheXXfnFUl73/v9v+f8GwoXZMZxe6owAAAAASUVORK5CYII=); }\n.ti-7 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAC50lEQVR42u2YP2hUQRDGv/cnxggGJFpJyjQ2BkHQyiamCFgK0U5sRBBjK4jaiWUQrLUQDNhF0S6l0cLGRg0Egmj8F0OMmpi7+9nM4jp5d+HuneYCWVj27e7M7Le7b2e+3QRQJ6dUHZ46HmDeZnuZlTVJdArAxHYCSVVnu1oWaNqGFQvAapKGJZ0y0BXry63eWgKazQmQR/UUGAUe8SdNA+eB3ZFcbrpNjdcOYNPUTzPAGNAb6WXNAG0FWC9wDnjqwCwBd4Bx4K3rewNcBvrdiqZlABYBu2iDxWkWuAYMRLJ9tsUvnOxn4IYDmjUCWtSYOmD9wHXgtRtsCjjj/rPM6WbACPAAWIl0PwG3gEEnm20EMHHAbgKLkeFlYAIYimRTYCeww8DlQJe1xWAP2fbPR/ZqwF3gYB0MKgI3aIYWzMga8Ay44H72Mvk08MQmHMa4Bxz3IBMjC5n5siuSrkYRoSLppaRJSXOSeiyHaNGsz00krUpaltQnaUjSMRcw7ksaDb7TR5LDZuiHpG77HrT8r1LN8prhORJctKTEA6wY8l2bQFi6raw2isVzkl6ZUGY5cTONDceh0sfdZnWr1jb7V6DvdMKab0AExiXttfqUpNuSuux/GZZ01lYmlTQm6X1J3WQd+6njqGV+7WvksyasvcfKS85xH4hstKq7zlEX0S2icsEOTkXSN9f/09pXIhmV1KVZwppFMmnB6csjO0kbdbcvTdsAtwFuA9ysUJdGd93cOc/E2kIOl/WQM+fbWtFNI+JQCDBmHZXIuCT9srZlq3+3vsBaFiOdMrqFKxiC9FFJ/QYylzQj6WMke9LKiqQBSc+jgH/CwluIIq3oJpKWJD32dCtQ/oeSRlxMrbmHITkepzr9req+k7Q/4PNbvGh3horNNiada450Js7wakEsbkY3rOaXRodkj1Hv7gZPaxs9vamk7r4igOG0TUr6EM3mfyZsZee3NOXPSr3ltW8lq1tmBTs+1P0GABi2dS8xzgIAAAAASUVORK5CYII=); }\n.ti-8 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAC50lEQVR42tWYO2gUURSGv5mdzauKQsCojWAKwcpCEGzSRMXCRhSx0cYmhRobEWwsfICkE2ItYquVlQoqiKUgiKBWKipEwWBidnf2t/AfuI6zmzXZ7KwDlzsz986dj/+ccx8nkkQ/XzF9fiW55woQ+b7RD4BRv5s4r+AxYANQB24Di/2gYARkMn4Exn2/xc9he+lB8tW+9w1olsBTcWkbJEnB+/UWKbYgab9MM5HFyMAarncDp4Bq2YCyWk1gAjgDPACeA0cdpBV6bEqCOXYMOAJMAfsDxQQ8CfsmJZk3Bg4ajsDEA8DrMn1QLp+AA8BlYDkIzibw1n2bZfmgApPeNUhWFjz3Zv1KAaw4CHYAj4FhwyTAZ+B9uDgkJSwMqVere8CQYavAdStIWYCRy6DX+QlgyQqeB64FfZvdDJLMwSsdbExS4AYwGcDNGa4aTEOBx0qRJFxe6ff1XdImvwvb8yXOPVda9Ku6vuTxl1w/9Phxq/+sBTBxvVfSTUmHAsiooN9xj73s+p2k0QCQbgJmipzUn9dM8E0UKLpH0qKkuqRU0rykiRZWWDNgHq5hk9X8PGuw7MdbDdR0n4akqRVcYtWARXCNQMGfru/btCOSXubapnOm7xpgBncigKv7/qqkF7kAeGbQ8N2V3FhdAyyCy0x6zm2jjspQrTAobgXKRd0EHCgway0XFFmfQUlzbqs5MDI1h9tNJ2sBXAmuWhCNFwMFP0ja3EnE/ivguAecbgOXd/RwTpuUdEHSttXCtQNcsIJVSU9zfjXTQRRWCsBZTYnb7Nki7zT2AY+8yJ8FZr2utkuNpMEaHa/lXJ2ssLEE+AEcNugd/7iTvE3aq+xW7AN9BpdSYm6maP8WHq7Twi3R+hwLCgFDX6kHhxxKSoX8BVg10JADo9c5wqYtddrnlUqSOwPMA9sNvrPErNvGjCsxWOb8b4BdVq6ME182PdVaZVjHgJE+SKx+8Znl/0sBRz2aRjpNkfAL79kX9XD59OAAAAAASUVORK5CYII=); }\n.ti-9 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAEgUlEQVR42s2Z24tXVRTHP+f3+81FY5SM0InpLqVFifSUJDpRERb20EOCTxERvUwPhS/1J1RE0I1QKQoLX+ymEF1VGskH7UJFlmNGJgVqdrOZ+Z1vL98Ni8P5zZzzm99EBw57n73X3mvttdZe37X3ySTxf35aNWmbQF7SN1X4zgABfR3myoDJXgmYmC0BPgCG/J1Z2AbwDbAhfLeBJ4G7XW96rtS/CRh3PZ+Ru6Qqb9PlTnV+1gb6CyX92YHuiKR+SZnfGXk3arrE09betFee21Q5cH+guwdYGPryYNJnXG96LnqhwbTahqQvrIm2y9zvb5KWmv5wCY2s1WHTNKrwrqpBhQ2yNfhT8tE2sMh+uAJYFfwN9wO8Afw8w2brWoMEf1km6feCZqZd/0jSdrdNBb9Lmlxf8OlZ3zoCxolfKREimlslwn1ps2Z1eDa6jJ8vumyUhKSs0JZMud31Zh1GWRdIklmwQ8B1BV8r890M+AO4GjgR4mqlpxsNNu302woaKnvS5njLwjXrCNetgG1rYSfw1yxM0/zbSkw/bwJijP0JeCmEmbKFNIBPgfdc13wLmPxnEhgFVgYfzI0w00Hg3Ni92W15bZ41tnyK/AskPRvCyNQM+Bz79kgaqRsHq+7ipKHFwG5gjVOslE5NA58DR63lpUaTIfdPAv3eKLcCX4XNNmcNZl7xoKRPrI2/XZ6S9KiklSXjRiQ94OxFks65PCHpioDtc0aSZI7nC4z2S1peWMhqSRsKjBdLerkw9oCklufO5iJgEm5tgcG4GeCy3/WtZp7aW2GuFwpzjFXxx6oCvhOc/oykK73y/iDI+ZJ+sQCXeGxfeAclfWasbks67rauNZjMdLl9btpCPtaB/r6wYx/qQHOb+yddbpxNi60KO3cNMOgdNwXsMK5OO2u+zHRbAvY+CHznOY4ZiweAD/19qWlvBt6cEWVm0GDyn6eCZg65bZNNXfU5LWlz8NP07J0tu64S1UdC/VuXrwEbgYlw7FQhi0lH0QngLuBVf38d6JbNlnDUhbpkwkFgL7DeZavDkTbSLCgRRr3A4tOhPhywuA84DowFjM7tq2khY6bpCxqNFjkbML5rAQ+Gld9gGFNIXEeDSRuGsGTy0cAj95hbgvYOhxyztoDJFOOuCzgPuNP1tMuvN+MBp1Zvu565Lw+p1irgWkeADNg3Vyxu+D0QAuxRSUMBqo5JOitpiwMyku6VdFLSDx4/4Pbd4RR4StIFhRNjbSRphbASYWqH25dLel3SVSXoc7HpVvj7kcIcj/cC6mKMerfA4DlJiwLdgDXYChpL4x+21hKC/OgkojHXZCGa+SKnSlHIg5LukLSww7gbJe0KON62oOuqJq51E9ZrgPcdYM85HgJ8D3zsa7jMoeQmYLX7//HGyX0lt6uXCWvRt5ZL2tdFyj/xX159tJyxHKmAwyclPSFpSV3h6pi4zNzYxLcD6xzjhm3iMz6j7Af2AL8WDv3zevURrz/aNW4j8m7Oxdkcb/mToFm4SU3tzXCA75pJ1uPfEFnVLKXq8y90LYPFWYuf3AAAAABJRU5ErkJggg==); }\n.ti-10 { --m:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAACu0lEQVR42t2Yy6tPURTHP3ufc1y53plQZHZnCuUvkGRqoMjAQDKQgZSZDChlTobKxMyErpIyMMCcQoZG1x1w5fo9loG1tJ3OY+9zf+f3u9m1O8+1z/d813MvJyKs55EnvOsAH1yPAelb1v0PDDr9283AEf17D7wDvgTPJy37Z4hI03QikunxkPw7zuv9Qo9VM0W2EkMdgxkw0r8b6b2BMjAACmA1eF7HQopsVmWbecvChapkDGzQc5uFzhwY1qwTKzsIvlnrJC6wiYvAOWCX3kM/slufO2AJ+B5lR/Wy5tE/gMfALT3n75qBvjM93pTZjSeKwxsuY9BY2At8CFTvSh4ZXktiHGyTHanajwOL5gc+sBWABWBOF8tKduNqgm/MjJE1kg6G5PiS4HjGcdmVHa4tUMuMQEYDdOs51f0CVqaEY6M6SDRADzzVWNgUiCdB0BC4BNxIZXAVWJ4SgytdVGyxay0M+pbIYGtnXcstSQzIVTndNUSE1vV9z+FiIQCQdVVBlw+3ZY5C37sDPADmlc18GgBF7appWv33DTgLvAIOB/bm+tg0GXt7IuSs4N2qxwPAS+AKcC8lCeQJwETffwHsC/YXTcMK3hGwCbgLHAWuAZ9iQOYdVLxDK56Ukal6c+Ak8Bz4GGNieQf7e6PVcRODxvh+YJuCK7TWvKBa8HVlfheAFqeGwImEH3oInFZwj3Qr8TWwUd9XmGmbFma2K5DLwKkSuF68OLZGNABvgdvqwbatHNFTbyZlWP69Xgo7U8kkKVWxD5hzkyhYJ1Xiyxr2ONLEYF8qTwFXVAEy1J+Dfskx7UK5HjdPtvbOoG/zvq2zcH+GnYXXIjIXdhbykud5jVlLwBnNAm4Kav0JPAOu6lbDxXRY54EtQcOnL3C2g1wuqb0WoIvNkxMelf3BJgbdDDw4KZOsi+76b3bUdbA8TUKwAAAAAElFTkSuQmCC); }\n";

        private static readonly System.Text.RegularExpressions.Regex SvgBlock = new System.Text.RegularExpressions.Regex(
            @"<svg\b[^>]*>.*?</svg>", System.Text.RegularExpressions.RegexOptions.Singleline | System.Text.RegularExpressions.RegexOptions.CultureInvariant);
        private static readonly System.Text.RegularExpressions.Regex SvgDefId = new System.Text.RegularExpressions.Regex(
            @"<(?:linearGradient|radialGradient|clipPath|pattern|mask|filter)\b[^>]*?\bid=""([A-Za-z][\w-]*)""", System.Text.RegularExpressions.RegexOptions.CultureInvariant);

        /// <summary>
        /// Gives the gradients of every drawing their own ids. The same drawing can appear on two pages
        /// (the "now" page and the competitions page); with shared ids the browser would paint one
        /// with the other's gradient, which lives on a hidden page and then draws nothing.
        /// </summary>
        internal static string ScopeSvgIds(string html)
        {
            try
            {
                int serial = 0;
                return SvgBlock.Replace(html, match =>
                {
                    string svg = match.Value;
                    var ids = SvgDefId.Matches(svg).Cast<System.Text.RegularExpressions.Match>().Select(m => m.Groups[1].Value).Distinct().ToList();
                    if (ids.Count == 0) return svg;
                    serial++;
                    foreach (var id in ids)
                    {
                        string scoped = id + "-s" + serial.ToString(CultureInfo.InvariantCulture);
                        svg = svg.Replace("id=\"" + id + "\"", "id=\"" + scoped + "\"")
                            .Replace("url(#" + id + ")", "url(#" + scoped + ")")
                            .Replace("href=\"#" + id + "\"", "href=\"#" + scoped + "\"");
                    }
                    return svg;
                });
            }
            catch (Exception) { return html; }
        }

        // recap-xi-v1: drawn ball and boot for goals and assists on the pitch cards (FotMob-style marks, our own drawing).
        private const string GaBall = "<svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"8\" cy=\"8\" r=\"6.6\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.2\"/><path d=\"M8 5.2l2.4 1.7-.9 2.8H6.5l-.9-2.8z\" fill=\"#111\"/><path d=\"M8 5.2V2M10.4 6.9l2.9-1M9.5 9.7l1.8 2.6M6.5 9.7l-1.8 2.6M5.6 6.9l-2.9-1\" stroke=\"#111\" stroke-width=\"1\"/></svg>";
        private const string GaBoot = "<svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M3 3.5h4.2l.6 4.1c1.9.4 3.7 1 4.9 1.9.7.5.9 1.3.9 2v.9H2.4c-.5 0-.8-.4-.7-.9z\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><path d=\"M2.2 11h11.4M4 13.6v-1.2M7 13.6v-1.2M10 13.6v-1.2\" stroke=\"#111\" stroke-width=\"1\"/></svg>";

        /// <summary>The look a new page opens with (set from [Panel] Theme).</summary>
        public static string DefaultTheme { get; set; } = "muk";

        private static string StartTheme => DefaultTheme is "classic" or "paper" or "club" or "muk-light" ? DefaultTheme : "muk";
        private static bool StartsLight => StartTheme is "paper" or "muk-light";

        private static string Hex(double r, double g, double b) =>
            "#" + ((int)Math.Round(Math.Max(0, Math.Min(1, r)) * 255)).ToString("x2") + ((int)Math.Round(Math.Max(0, Math.Min(1, g)) * 255)).ToString("x2")
                + ((int)Math.Round(Math.Max(0, Math.Min(1, b)) * 255)).ToString("x2");

        /// <summary>WCAG relative luminance of a colour (0 black … 1 white).</summary>
        private static double RelativeLuminance((double R, double G, double B) c)
        {
            static double Linear(double x) => x <= 0.03928 ? x / 12.92 : Math.Pow((x + 0.055) / 1.055, 2.4);
            return 0.2126 * Linear(c.R) + 0.7152 * Linear(c.G) + 0.0722 * Linear(c.B);
        }

        private static (double R, double G, double B) FromHsv(double h, double s, double v)
        {
            h = (h % 1 + 1) % 1 * 6;
            int i = (int)Math.Floor(h);
            double f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
            return i switch { 0 => (v, t, p), 1 => (q, v, p), 2 => (p, v, t), 3 => (p, q, v), 4 => (t, p, v), _ => (v, p, q) };
        }

        /// <summary>CSS variables of the club look, from the crest's main colour. Black, white and grey
        /// clubs get neutral greys; the accent is always bright enough to read on the dark page.</summary>
        private string ClubThemeStyles()
        {
            var (r8, g8, b8) = _art.ClubColor;
            double r = r8 / 255.0, g = g8 / 255.0, b = b8 / 255.0;
            double max = Math.Max(r, Math.Max(g, b)), min = Math.Min(r, Math.Min(g, b)), d = max - min;
            double h = d == 0 ? 0 : max == r ? ((g - b) / d) / 6 : max == g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
            double s = max == 0 ? 0 : d / max;
            bool neutral = s < 0.18 || max < 0.12;
            double sat = neutral ? 0 : Math.Max(0.45, Math.Min(0.9, s));
            string Hsv(double value, double saturation) { var c = FromHsv(h, saturation, value); return Hex(c.R, c.G, c.B); }
            // Deep blues and purples are dark even at full brightness: take saturation out until the
            // accent reads well on the dark surfaces (contrast of about 4.5 or more).
            double accentSat = Math.Min(0.75, sat);
            while (!neutral && accentSat > 0.2 && RelativeLuminance(FromHsv(h, accentSat, 1.0)) < 0.28) accentSat -= 0.05;
            var accent = neutral ? (0.91, 0.91, 0.93) : FromHsv(h, accentSat, 1.0);
            string accentHex = Hex(accent.Item1, accent.Item2, accent.Item3);
            string rgb = string.Join(",", new[] { accent.Item1, accent.Item2, accent.Item3 }.Select(x => ((int)Math.Round(x * 255)).ToString(CultureInfo.InvariantCulture)));
            // Dark text on the accent unless white reads better (the crossover is near 0.18).
            string onAccent = RelativeLuminance(accent) > 0.18 ? "#14100a" : "#ffffff";
            var sb = new StringBuilder();
            sb.Append(":root[data-theme=club]{--base:").Append(Hsv(0.07, sat)).Append(";--panel:").Append(Hsv(0.13, sat))
              .Append(";--soft:").Append(Hsv(0.18, sat * 0.9)).Append(";--line:").Append(Hsv(0.30, sat * 0.8))
              .Append(";--nav:").Append(Hsv(0.10, sat)).Append("e6;--gold:").Append(accentHex).Append(";--gold-deep:").Append(Hsv(0.75, Math.Min(0.8, sat + 0.05)))
              .Append(";--gold-soft:rgba(").Append(rgb).Append(",.14);--acc-rgb:").Append(rgb).Append(";--on-accent:").Append(onAccent)
              .Append(";--tab-active:").Append(accentHex).AppendLine("}");
            sb.Append("[data-theme=club] body{background:radial-gradient(1100px 520px at 50% -260px,rgba(").Append(rgb).Append(",.16),transparent 72%) no-repeat,var(--base)}\n");
            sb.Append("[data-theme=club] .masthead{background:linear-gradient(90deg,").Append(Hsv(0.42, sat)).Append(',').Append(Hsv(0.22, sat)).Append(");border-bottom-color:rgba(").Append(rgb).Append(",.45)}\n");
            sb.Append("[data-theme=club] .hero{background:radial-gradient(520px 340px at 14% 50%,rgba(").Append(rgb).Append(",.20),transparent 70%),linear-gradient(135deg,")
              .Append(Hsv(0.30, sat)).Append(" 0%,").Append(Hsv(0.16, sat)).Append(" 55%,").Append(Hsv(0.10, sat)).Append(" 100%)}\n");
            return sb.ToString();
        }

        public const string ThemeStyles = @"
/* v4.1 now page: facts on the left, the league table on the right, the chart below */
.now-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.3fr); gap:16px; align-items:start; margin-bottom:16px; }
.now-left { display:grid; gap:16px; min-width:0; }
.now-right { min-width:0; }
.now-right table th,.now-right table td { padding:6px 8px; font-size:13.5px; }
.chart-pair { display:grid; grid-template-columns:minmax(0,1.65fr) minmax(0,1fr); gap:16px; align-items:start; margin:0 0 16px; }
.chart-pair .season-chart { margin:0; }
.chart-pair .chart-layout { grid-template-columns:minmax(0,1fr); gap:12px; }
.chart-pair .chart-side .facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:0 14px; }
.chart-pair-side { min-width:0; }
.chart-pair { align-items:stretch; }
.chart-pair-main { display:flex; min-width:0; }
.chart-pair-main > .season-chart { flex:1; }
.chart-pair-side { display:flex; flex-direction:column; gap:16px; }
.chart-pair-side > .group:last-child { flex:1; }
/* v4.3: the jump bar reads as small links, not as a third row of tabs */
nav.jump { gap:0; margin:-4px 0 18px; padding:6px 0; border-top:1px dashed var(--line); border-bottom:1px dashed var(--line); }
nav.jump button { border:0; border-left:1px solid var(--line); border-radius:0; background:none; color:var(--muted); padding:1px 10px; font-size:12.5px; }
nav.jump button:first-of-type { border-left:0; }
nav.jump button:hover { color:var(--gold); transform:none; }
nav.jump { flex-wrap:nowrap; overflow-x:auto; white-space:nowrap; scrollbar-width:none; -webkit-mask-image:linear-gradient(90deg,#000 94%,transparent); mask-image:linear-gradient(90deg,#000 94%,transparent); }
nav.jump::-webkit-scrollbar { display:none; }
nav.jump span { flex:none; margin-right:8px; }
nav.jump button { flex:none; }
/* v4.5 achievement codex: progress, search and filter */
.codex-overview { display:grid; grid-template-columns:minmax(200px,260px) minmax(0,1fr); gap:16px; align-items:stretch; margin:6px 0 14px; }
.codex-total { position:relative; padding:16px 18px 22px; border:1px solid var(--line); border-radius:10px; background:var(--soft); }
.codex-total span { display:block; color:var(--muted); font-size:12.5px; font-weight:700; }
.codex-total strong { font-size:28px; font-weight:800; letter-spacing:-.02em; }
.codex-total em { margin-left:8px; font-style:normal; color:var(--gold); font-weight:800; }
.codex-total b,.codex-cats b { position:absolute; left:18px; right:18px; bottom:12px; height:6px; border-radius:3px; background:linear-gradient(90deg,var(--gold) var(--p),rgba(var(--acc-rgb),.16) var(--p)); }
.codex-cats { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px; }
.codex-cats li { position:relative; padding:9px 12px 18px; border:1px solid var(--line); border-radius:8px; background:var(--panel); display:flex; justify-content:space-between; gap:8px; font-size:12.5px; }
.codex-cats li span { color:var(--muted); font-weight:700; }
.codex-cats li strong { font-variant-numeric:tabular-nums; }
.codex-cats b { left:12px; right:12px; bottom:8px; height:4px; }
.codex-tools { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:0 0 12px; }
.codex-search { flex:1 1 220px; max-width:360px; padding:8px 12px; border-radius:8px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font:inherit; font-size:13.5px; }
.codex-search:focus { outline:2px solid rgba(var(--acc-rgb),.5); outline-offset:1px; }
.codex-show { display:inline-flex; border:1px solid var(--line); border-radius:8px; overflow:hidden; }
.codex-show button { border:0; background:var(--panel); color:var(--muted); padding:7px 14px; font:inherit; font-size:13px; font-weight:700; cursor:pointer; }
.codex-show button + button { border-left:1px solid var(--line); }
.codex-show button.on { background:var(--gold); color:var(--on-accent); }
.codex-nomatch { color:var(--muted); }
@media (max-width:700px) { .codex-overview { grid-template-columns:1fr; } }
/* v4.5 main tabs: one picture per tab, the open one in the accent colour */
.tabs { gap:0 6px; }
.tabs a { display:inline-flex; align-items:center; gap:7px; padding:12px 10px 11px; border-radius:8px 8px 0 0; }
.tabs a:hover { background:rgba(var(--acc-rgb),.08); }
.subtabs { padding-top:10px; padding-bottom:10px; gap:6px; }
.subtabs .sub { font-size:13px; padding:5px 14px; }
/* v4.3: no empty holes. Cards side by side share one height; the last card of a column takes the rest. */
.group-grid { align-items:stretch; grid-auto-flow:row dense; }
.split { align-items:stretch; }
.now-top { align-items:stretch; }
.now-left { display:flex; flex-direction:column; gap:16px; }
.now-left > .group:last-child { flex:1; }
.now-right > .group { height:100%; }
@media (max-width:1000px) { .chart-pair { grid-template-columns:1fr; } }
@media (max-width:900px) { .now-top { grid-template-columns:1fr; } }

/* v4 looks */
.tabs a { font-size:15px; font-weight:600; padding:12px 1px 11px; }
.nav-wrap { padding-bottom:0; }
.subtabs .sub:first-child { margin-left:0; }
.subtabs { display:flex; flex-wrap:wrap; gap:6px; }
.subtabs .sub { display:none; align-items:center; margin:0 0 10px; padding:4px 12px; border:1px solid var(--line); border-radius:999px; color:var(--muted); font-size:13px; font-weight:700; text-decoration:none; white-space:nowrap; }
.subtabs .sub:hover { color:var(--ink); border-color:var(--gold); }
.cta { color:var(--on-accent); }
[data-theme=club] .tile { background:linear-gradient(180deg,var(--panel),var(--soft)); }
[data-theme=club] .brand .season { border-color:rgba(255,255,255,.25); color:rgba(255,255,255,.85); }
[data-theme=club] .tabs a { color:rgba(255,255,255,.72); } [data-theme=club] .tabs a:hover { color:#fff; }
[data-theme=club] .page-title::before { color:var(--gold); }
html[data-theme=paper] { color-scheme:light; --base:#f6f2ea; --panel:#fffdf8; --soft:#efe9dd; --line:#cfc7b8; --hair:rgba(0,0,0,.08); --stripe:rgba(0,0,0,.025); --ink:#1a1a1a; --muted:#5a5650; --faint:#8a857c; --accent:#3a2a1a; --gold:#8a1c1c; --gold-deep:#6e1414; --gold-soft:rgba(138,28,28,.09); --acc-rgb:138,28,28; --on-accent:#ffffff; --nav:rgba(246,242,234,.95); --gain:#1f7a4d; --cost:#b3261e; --tab-active:#8a1c1c; --shadow:none; --radius:4px; }
html[data-theme=paper] body { background:var(--base); }
html[data-theme=paper] .masthead { border-bottom:3px double #1a1a1a; }
html[data-theme=paper] .hero { background:var(--panel); border:0; border-top:4px double #1a1a1a; border-bottom:1px solid #1a1a1a; border-radius:0; box-shadow:none; }
html[data-theme=paper] .hero::before, html[data-theme=paper] .hero::after { display:none; }
html[data-theme=paper] .page-title, html[data-theme=paper] .hero h1, html[data-theme=paper] .hero h2, html[data-theme=paper] h3, html[data-theme=paper] .grade-name, html[data-theme=paper] .wrap-big
  { font-family:'Noto Serif KR','Nanum Myeongjo','NanumMyeongjo','Batang','Times New Roman',serif; letter-spacing:-.01em; }
html[data-theme=paper] .chapter-head { border-bottom:2px solid #1a1a1a; }
html[data-theme=paper] .tile { background:var(--panel); border-radius:0; box-shadow:none; }
html[data-theme=paper] .tile .value { background:none; -webkit-background-clip:initial; background-clip:initial; color:#1a1a1a; }
html[data-theme=paper] .pane, html[data-theme=paper] .group, html[data-theme=paper] .fort, html[data-theme=paper] .fort-box, html[data-theme=paper] .fort-stats > div { border-radius:4px; box-shadow:none; }
html[data-theme=paper] .subtabs .sub { border-radius:0; }

/* v4.3 readability: text on the accent follows the theme (dark on bright accents, white on deep ones) */
.cta,.match-card.won .match-result,.mvp-label,.pitch-rating,.pager .next,.next,.share-head .share-save,.replay-controls .replay-play,.mvpv-btn,.mvpv-crown,.season-menu .current,.grade-ladder li.here,.badge-filter button.on,.to-top:hover { color:var(--on-accent) !important; }
.cta,.pager .next,.next,.mvp-label,.share-head .share-save,.replay-controls .replay-play,.mvpv-btn { background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0)),var(--gold) !important; }
.pager .next:hover,.next:hover { filter:brightness(1.08); }
.page-position { color:var(--muted); }
/* no tiny labels */
.badge small,.badge small i,.badge-new,.badge-again,.heat small,.codex-row li i { font-size:11.5px; }
.growth-stats dd { white-space:normal; }
.grade-ladder li { opacity:1; color:var(--muted); font-size:12.5px; }
.grade-ladder li.passed { color:var(--ink); }
.fort-history em { font-size:11.5px; color:var(--muted); }
/* paper: the dark showcase pieces keep their look, with light text inside */
[data-theme=paper] :is(.match-cover,.season-mvp,.pitch-field,.stocks,.season-menu,.glance-room,.troom,.pack,.museum-hall,.frame,.fut-pitch,.fut,.fut-binder,.fut-pack) { --ink:#f3f4f6; --muted:#c3cad4; --faint:#a4adb8; --line:#3a4350; --gold:#f2b8a8; --acc-rgb:242,184,168; --on-accent:#1a1a1a; --gain:#4ade80; --cost:#f87171; color:#f3f4f6; }
[data-theme=paper] .fort-next { color:var(--gold) !important; }
.fut-foot,.fut-kind { font-size:11px; }
[data-theme=paper] .transfer-metrics .facts>div { background:var(--panel); border:1px solid var(--line); }
[data-theme=paper] .transfer-metrics .facts dd { color:var(--ink); }
[data-theme=paper] .badge em { color:color-mix(in srgb,var(--medal) 45%,#1a1a1a); font-size:11.5px; }
[data-theme=paper] .growth-stats div { background:var(--soft); }
[data-theme=paper] .growth-trend { color:color-mix(in srgb,var(--trend) 75%,#000); }
[data-theme=paper] .badge-tally b,[data-theme=paper] .badge-tally em { color:var(--ink); }
/* recap-muk-v1: 먹빛 (야고비 6 default). Flat ink greys with one warm accent; a dark and a light version. */
html[data-theme=muk] { color-scheme:dark; --base:#121212; --panel:#1c1c1c; --soft:#242424; --line:#2e2e2e; --hair:rgba(255,255,255,.06); --stripe:rgba(255,255,255,.022); --ink:#ededed; --muted:#b4b4b4; --faint:#8c8c8c; --accent:#ededed; --gold:#f2b134; --gold-deep:#c98d1c; --gold-soft:rgba(242,177,52,.12); --acc-rgb:242,177,52; --on-accent:#171307; --nav:rgba(18,18,18,.94); --gain:#5ad394; --cost:#ff8574; --tab-active:#f2b134; --shadow:none; --radius:10px; }
html.light[data-theme=muk-light] { color-scheme:light; --base:#e4e4e0; --panel:#f6f6f3; --soft:#ebebe7; --line:#cbcbc6; --hair:rgba(0,0,0,.07); --stripe:rgba(0,0,0,.03); --ink:#171716; --muted:#3c3c39; --faint:#5e5e5a; --accent:#171716; --gold:#9a6400; --gold-deep:#7a4f00; --gold-soft:rgba(154,100,0,.10); --acc-rgb:154,100,0; --on-accent:#ffffff; --nav:rgba(228,228,224,.95); --gain:#17703f; --cost:#b3261e; --tab-active:#9a6400; --shadow:none; --radius:10px; }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] body { background:var(--base); }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .masthead { background:var(--panel); border-bottom:1px solid var(--line); }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .hero { background:var(--panel); border:1px solid var(--line); box-shadow:none; }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .hero::before, html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .hero::after { display:none; }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .tile { background:var(--panel); box-shadow:none; }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .tile .value { background:none; -webkit-background-clip:initial; background-clip:initial; color:var(--ink); }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] :is(.pane,.group,.fort,.fort-box) { box-shadow:none; }
html:is([data-theme=muk],[data-theme=muk-light])[data-theme] .page-title::before { color:var(--gold); }
[data-theme=muk-light] :is(.match-cover,.season-mvp,.pitch-field,.stocks,.season-menu,.glance-room,.troom,.pack,.museum-hall,.frame,.fut-pitch,.fut,.fut-binder,.fut-pack) { --ink:#ededed; --muted:#c4c4c4; --faint:#a0a0a0; --line:#3a3a3a; --gold:#f2b134; --acc-rgb:242,177,52; --on-accent:#171307; --gain:#4ade80; --cost:#f87171; color:#ededed; }
[data-theme=muk-light] .key-hint { background:rgba(246,246,243,.96); }
html[data-theme=muk-light][data-theme] :is(.notice,.tone-soon) { color:#7a4f00; }
html[data-theme=muk-light][data-theme] .fan-persona { color:var(--ink) !important; }
html[data-theme=muk-light][data-theme] :is(.fan-head em,.fort-next) { color:#9a3412 !important; }
/* recap-tidy-v1: the floating buttons sit in their own lane and never cover the last card */
body { padding-bottom:120px; }
.share-buttons, .share-open { bottom:22px; right:80px; }
.share-buttons { flex-direction:row; align-items:center; }
.share-open { padding:9px 14px; font-size:13.5px; box-shadow:0 8px 20px -10px rgba(0,0,0,.8); }
@media (max-width:900px) { .share-buttons, .share-open { right:76px; } .share-buttons { flex-direction:column; align-items:flex-end; } }
.key-hint { bottom:auto; top:14px; }
.key-hint.show { transform:translate(-50%,0); }
.pitch-meta { display:flex; align-items:center; justify-content:center; flex-wrap:nowrap; white-space:nowrap; gap:3px; }
.pitch-ga { display:inline-flex; gap:3px; }
.pitch-ga i { display:inline-flex; align-items:center; gap:2px; font-style:normal; font-size:12px; font-weight:800; color:#fff; background:rgba(0,0,0,.55); border-radius:99px; padding:0 5px 0 1px; line-height:16px; }
.pitch-ga svg { width:14px; height:14px; flex:none; }
.joined { margin-top:26px; padding-top:18px; border-top:1px solid var(--line); }
.joined-title { margin:0 0 12px; font-size:18px; font-weight:800; color:var(--ink); }
.joined-title::before { content:''; display:inline-block; width:4px; height:16px; margin-right:8px; border-radius:2px; background:var(--gold); vertical-align:-2px; }
.in-brand.share-buttons, .in-brand.share-open, .in-brand .share-open { position:static !important; box-shadow:none !important; }
.in-brand.share-buttons { flex-direction:row !important; align-items:center; gap:6px; margin-right:8px; }
.in-brand .share-open, .in-brand.share-open { padding:5px 12px !important; font-size:12.5px !important; }
.fan-extra { display:none !important; }
.fans-more-toggle:checked ~ .fans-feed .fan-extra { display:flex !important; }
.fans-more-toggle:checked ~ .fans-more { display:none; }
.fans-more { display:inline-block; margin:10px 0 4px; padding:7px 16px; border:1px solid var(--line); border-radius:99px; color:var(--ink); font-size:13.5px; font-weight:700; cursor:pointer; background:var(--soft); }
.fans-more:hover { border-color:var(--gold); }
.hero-tiles { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin:0; align-self:center; }
.hero-tiles .tile { padding:14px 16px; }
.hero-tiles .tile .value { font-size:clamp(24px,2.6vw,34px); }
@media (max-width:760px) { .hero-tiles { grid-template-columns:repeat(4,minmax(0,1fr)); } }
/* recap-art-v2: Magnific picture band behind each page title, dark looks only (light/paper/print keep the plain head) */
.chapter-head > .page-band { display:none; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .chapter-head.has-band { position:relative; overflow:hidden; min-height:118px; padding:22px 24px 18px; border:1px solid var(--line); border-radius:14px; align-items:flex-end; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .chapter-head > .page-band { display:block; position:absolute; inset:0; z-index:0; background:var(--picture) center/cover no-repeat; opacity:.62; pointer-events:none; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .chapter-head > .page-band::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg,var(--base) 10%,color-mix(in srgb,var(--base) 62%,transparent) 48%,color-mix(in srgb,var(--base) 25%,transparent)); }
.chapter-head.has-band > :not(.page-band) { position:relative; z-index:1; }
.hero > .hero-band { display:none; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .hero.has-band { position:relative; overflow:hidden; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .hero > .hero-band { display:block; position:absolute; inset:0; z-index:0; background:var(--picture) center 40%/cover no-repeat; opacity:.66; pointer-events:none; }
html:not([data-theme=muk-light]):not([data-theme=paper]) .hero > .hero-band::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg,var(--panel) 8%,color-mix(in srgb,var(--panel) 55%,transparent) 60%,color-mix(in srgb,var(--panel) 30%,transparent)); }
.hero.has-band > :not(.hero-band) { position:relative; z-index:1; }
@media print { html .hero > .hero-band { display:none !important; } }
@media print { html:not([data-theme]) .chapter-head > .page-band, html .chapter-head > .page-band { display:none !important; } html .chapter-head.has-band { min-height:0 !important; padding:0 0 18px !important; border:0 !important; border-bottom:1px solid var(--line) !important; border-radius:0 !important; } }
";
    }
}
