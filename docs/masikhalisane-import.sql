-- Masikhalisane register import — run ONCE in the Supabase SQL editor
-- after creating the village group. Replace '<ORG_ID>' with the group id
-- (visible in the app URL as /app/<ORG_ID>). Adjust the first-cycle date and
-- the R50 amount if needed. 17 weekly cycles ending this week.
select public.import_register_history(
  '<ORG_ID>',
  $json${
  "maxTicks": 17,
  "lines": [
    {
      "name": "NKWALINI",
      "members": [
        {
          "name": "Debra Sithole",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Irene Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mthandazo Hadebe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ophias Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Rise Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Vigilance Sangweni",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Priviledge Moyo",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Fanelo Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Kainot Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nozithelo Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Cynthia Jele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Memory Hadebe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Novuyo Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Melody Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zamani Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Liberty Sangweni",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Pretty Sithole",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ntandoyenkosi Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thandolwenkosi Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Wellington Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Phathisani Ndebele",
          "aligned": "PPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ntombikayise Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bernad Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Potrait Sangweni",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Proven Sangweni",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Judith Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Vusumuzi Siziba",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mkhaliphi Ncube",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Nehemia Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mduduzi Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Emmarson Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Letshani Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Essie Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mayibongwe Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lindile Dube",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Mbusi Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Musa Ndebele",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Siphiwe. M. Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Phumie Ngwenya",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Leticia Sithole",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thulani Sithole",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Metron Gumbo",
          "aligned": "NNNNDPPPPPPPPPPPP"
        },
        {
          "name": "Noah Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thokozani Sithole",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Kholwani Tshabalala",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Vuyisile Ncube",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Nobuhle Ncube",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Shyleen Mpofu",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Lavet Mpofu",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Israel Mpofu",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Sikhangele Mpofu",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Sinikiwe Mpofu",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Sehlelo Gumbo",
          "aligned": "NNNNNNNDPPPPPPPPP"
        },
        {
          "name": "Nokukhanya Ncube",
          "aligned": "NNNNNNNNPPPPPPP"
        },
        {
          "name": "Julian Sithole",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Dumiso Magaya Ncube",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Simiso Mahlangu",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Deputy Ndlovu",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Leos Dube",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Mphathisi Ma",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Khulekani Mahlangu",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Nephat Ndebele",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Pink Ndebele",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Nicole Sikhosana",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Shephard Gumbo",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Nkosiyazi Ndebele",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Nothabo Mahlangu",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Dalumuzi Sithole",
          "aligned": "NNNNNNNNNNNNNNP"
        }
      ]
    },
    {
      "name": "SIPEPA",
      "members": [
        {
          "name": "Maxwell Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mayibongwe Sipepa",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gulu Stanley Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sithabile Sipepa Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkosiyabo Big Fish Khumalo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Qinisela Mlevu Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mrs LB Gulu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Precious Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mrs L Bakwenene Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sibhekinkosi Mondela",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Dingumuzi Sipepa Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Giyane Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Siphilisiwe Mlevu Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nicholas Mnkandla",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Hlengani Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sazini Mpala",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Onele Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkanyiso Mlevu Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "SaNqa Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zwelani Ncube",
          "aligned": "NNNNNNNNNNNNNDPPP"
        },
        {
          "name": "Mthunzi Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Absolom Mondela",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Makhosini Mondela",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sindile Gulu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nothando Mhlophe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Annacleta Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Hlolani Mlevu Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Phathisani Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sithunywe Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Memory Tamuhla Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Advocate Sipepa Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ackim Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Simelinkosi Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mr L S Sipepa",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Macitsha Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Patson Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Givemore Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lungile Gulu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thulani Mondela",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nhlanhla Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Patricia Mbewe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Daniso Sigola",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nombeko Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mbuso Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Angela Sigwazi Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nagraciaus Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gift Bhase Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Samuel Sipepa Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ishmael Chisale",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bongani Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Beauty Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Fortune Moyo",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Dumoluhle Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nicholas Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sibuyile Moyo",
          "aligned": "NNNNNNNNNPPPPPP"
        },
        {
          "name": "Sharon",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zamani Herbert Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Clemencia Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ziphongezipho Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Esnath Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mduduzi Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mkhokheli Dube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sindisiwe Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lethukuthula Gulu Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Blessings Tembedza",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Sibahle Gulu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Cingisisa Mondela",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Charity Ncube",
          "aligned": "NNNNNNNNNNNNNDPPP"
        },
        {
          "name": "Maqhawe Ncube",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Iphithule Nkomo",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Bukhosi Mondela",
          "aligned": "NNNNNNNNNDPPPPPPP"
        },
        {
          "name": "Musa Nyoni",
          "aligned": "NNNNNNNNNPPPPPP"
        },
        {
          "name": "Farai Tembedza",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Elford Sibanda",
          "aligned": "NNNNNNNNNNNNPPP"
        }
      ]
    },
    {
      "name": "MKHETHWA",
      "members": [
        {
          "name": "Ernest Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gilbert Tshuma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ndumiso Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Margaret Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkanyiso Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Brilliant Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ndodana Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ever Silungwe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Dumisani Nombembe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sitshengisiwe Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thembelani Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Anele Bhebhe",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Sharon Sangweni",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Braine Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lizwi Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Virginia Tshuma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Jabulani Masuku",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Precious J Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zanele Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Philani Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Marvellous Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mphathisi Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Innocentia Ma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Cabangani D Sipepa",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thembani Ma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Makhosini Nombembe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thembelihle Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lungani Mtshayisa",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Priviledge Silungwe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zibuse Mathema",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkosilathi Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sakhile Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Felix Ma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Barnabas Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Qinisela Masuku",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Nkosilathi Nyoni",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sipho Langa",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ruth Phiri",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Fedrick Dube",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Meluleki Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Arnold Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Paul Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Prince Phiri",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Emmaculate Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bornwell Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mduduzi Ndebele",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Prince Ndebele",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Gracious Sibindi",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Godfrey Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thulani Ndimande",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Irene Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zamimpilo Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Khumbulani Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sibongile Tshuma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nobuhle Nombembe",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Abednico Mpofu",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Rachel Dube",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Matilda Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Khulekani Sibanda",
          "aligned": "NNNNNNDPPPPPPPPPP"
        },
        {
          "name": "Thabani Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ntokozo Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Jabulani Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Permit Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Thembani Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Emmanuel Bhebhe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Moreblessing Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Yvonne Karambo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Vincent Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Tichaona Jena",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Michael Sibanda",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Justice Nkomo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Princess Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Dedani Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Zenzo Phiri",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Simangaliso Maseko",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Memory Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gift Dlamini",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Brighton Kalambo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Misheck Maxhoza Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Theodora Dlamini",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Simayedwa Ndimande",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Busani A Khumalo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Shumirai Ngwenyama",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Pretty Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ndaba Mpofu",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Violet Silungwe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lisithandile Gumbo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mthokozisi Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gugulethu Masuku",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Mzimkhulu Mathema",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Pascar Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ntando Maqonda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bernard Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bigboy Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bambanani Ndimande",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Melody Moyo",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Philip Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Derrick Sibanda",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Bekezela Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Simon Mwale",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Lisbon Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Bekithemba Gumbo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Melisa Maqonda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Siphiwe Maseko",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mbonisi Tshuma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Edmos Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Meluleki Gumbo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Joseph Netha",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Sukoluhle Ngwenya",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Gibson Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Tapiwa Ncube",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Tessa Kalambo",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Hillary Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Moreblessing Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nqobizitha Mpofu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mehluli Sibindi",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Annie Sibindi",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Mejury Moyo",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkosilathi Mpofu",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Jennifer Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sithembiso Masuku",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Janet Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Margret Ndebele",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Thembekile Ma",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Sipho Ndimande",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Adam Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nomthandazo Nombembe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nosisa Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Pulley Maqonda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Mthabisi Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Elizabeth Silungwe",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkululeko Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Fisani Ndebele",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Benjamin Ncube",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Simangele Sibanda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sibongile Silundu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nontokozo Sibindi",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Norman Sibindi",
          "aligned": "NNNNNNNNNNDPPPPPP"
        },
        {
          "name": "Buhle Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nkosilesisa Sibanda",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Mthokozisi Mathema",
          "aligned": "NNNNNNNNPPPPPPP"
        },
        {
          "name": "Xolani Ndebele",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Donald Tshuma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Sitshengisiwe Ndlovu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Nesisa Gulu",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Marvelous Masuku",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "'Micah Maqonda",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Saul Mhlanga",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Fortune Ncube",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Hoxton Mathema",
          "aligned": "NNNNNNNDPPPPPPPPP"
        },
        {
          "name": "Siphosami Ncube",
          "aligned": "NNNNNDPPPPPPPPPPP"
        },
        {
          "name": "Thabolweth Ma",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ruramai Jena",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Ndumiso Netha",
          "aligned": "NPPPPPPPPPPPPPPPP"
        },
        {
          "name": "Faith Mdlongwa",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Sebastian Ma",
          "aligned": "NNNNNNNNNNDPPPPPP"
        },
        {
          "name": "Hlengiwe Maseko",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Prisca Silungwe",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Albert Ngwenya",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Shillah Masuku",
          "aligned": "NNNNPPPPPPPPPPP"
        },
        {
          "name": "Innocent Mpofu",
          "aligned": "NNNNNNNDPPPPPPPPP"
        },
        {
          "name": "Shelton Ndebele",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Masimba Nkomo",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Mthokozisi Sibindi",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Theophilous Dlamini",
          "aligned": "NNNNNPPPPPPPPPP"
        },
        {
          "name": "Champion Ndebele",
          "aligned": "NNNNNNPPPPPPPPP"
        },
        {
          "name": "Kazaret Mathema",
          "aligned": "NNNNNNNNDPPPPPPPP"
        },
        {
          "name": "khuzana Ncube",
          "aligned": "NNNNNNNNDPPPPPPPP"
        },
        {
          "name": "Paul Sikhosana",
          "aligned": "NNNNNNNNDPPPPPPPP"
        },
        {
          "name": "Gift Mkhwananzi",
          "aligned": "NNNNNNNNPPPPPPP"
        },
        {
          "name": "Lucky Mnkandla",
          "aligned": "NNNNNNNNDPPPPPPPP"
        },
        {
          "name": "Mike Mpofu",
          "aligned": "NNNNNNNPPPPPPPP"
        },
        {
          "name": "Siduduzile Mpofu",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Philiso Sangweni",
          "aligned": "NNNNNNNNNDPPPPPPP"
        },
        {
          "name": "Patricia Mpofu",
          "aligned": "NNNNNNNNNNDPPPPPP"
        },
        {
          "name": "Calstus Ma",
          "aligned": "NNNNNNNNNPPPPPP"
        },
        {
          "name": "Mdungazwe Ma",
          "aligned": "NNNNNNNNNPPPPPP"
        },
        {
          "name": "Abraham Mkhwananzi",
          "aligned": "NNNNNNNNNPPPPPD"
        },
        {
          "name": "Mncedisi Tshuma",
          "aligned": "NNNNNNNNNPPPPPP"
        },
        {
          "name": "Bongani Sibanda",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Thandani Ndimande",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Bonisani Mpofu",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Nkosana Sikhosana",
          "aligned": "NNNNNNNNNNPPPPP"
        },
        {
          "name": "Ian Gulu",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Talent Gulu",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Lot Ndebele",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Lawrence Ndebele",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Maureen Ndebele",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Mlungisi Tshuma",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Onesimo Sibanda",
          "aligned": "NNNNNNNNNNNNDPPPD"
        },
        {
          "name": "Sindile Sangweni",
          "aligned": "NNNNNNNNNNNNDPPPP"
        },
        {
          "name": "Prisca Sibanda",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Thabani Ndebele",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Njabulo Ndebele",
          "aligned": "NNNNNNNNNNNPPPP"
        },
        {
          "name": "Fortune Dube",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Phumuleni Mpofu",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Aska Mpofu",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Leoline Ndaba",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Mthulisi Given Maqonda",
          "aligned": "NNNNNNNNNNNNPPP"
        },
        {
          "name": "Opher Gulu Sibanda",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Mavusani Ndebele",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Qaphelani Dube",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Sylivia Tshuma",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Monalisa Dliwayo",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Sipho Sibindi",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Andile Maqonda",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Clearance Nkomo",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Nomalanga Silungwe",
          "aligned": "NNNNNNNNNNNNNPP"
        },
        {
          "name": "Sithabile Ndlovu",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Mpumelelo Mpofu",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Susan Nkomo",
          "aligned": "NNNNNNNNNNNNNNP"
        },
        {
          "name": "Butholezwe Sangweni",
          "aligned": "NNNNNNNNNNNNNNP"
        }
      ]
    }
  ]
}$json$::jsonb,
  5000,
  '2026-09-01'
);
